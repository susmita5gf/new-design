const admin = require("firebase-admin");
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { randomInt } = require("crypto");

admin.initializeApp();

const db = admin.firestore();
const region = "us-central1";
const allowedGames = new Set([
    "addition", "subtraction", "ludo", "chess", "memory",
    "carrom", "runner", "iq", "car", "brain"
]);
const roomCodePattern = /^[A-HJ-NP-Z2-9]{6}$/;
const roomCodeAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const unsafeChatPattern = /(?:https?:\/\/|www\.|[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\+?\d[\d\s().-]{7,}\d))/iu;
const abusiveLanguagePattern = /\b(?:fuck(?:ing)?|shit|bitch|asshole|bastard|kill\s+yourself)\b/iu;
const abusiveBanglaWords = ["চোদ", "মাগী", "খানকি"];

function requireUser(request) {
    if (!request.auth) {
        throw new HttpsError("unauthenticated", "Sign in is required.");
    }
    return request.auth.uid;
}

function validateRoomCode(roomCode) {
    if (typeof roomCode !== "string" || !roomCodePattern.test(roomCode)) {
        throw new HttpsError("invalid-argument", "Room code is invalid.");
    }
}

function getRoomRef(roomCode) {
    return db.collection("onlineRooms").doc(roomCode);
}

function generateRoomCode() {
    return Array.from({ length: 6 }, () =>
        roomCodeAlphabet[randomInt(roomCodeAlphabet.length)]
    ).join("");
}

function assertRoomMember(room, uid) {
    if (room.hostUid !== uid && room.guestUid !== uid) {
        throw new HttpsError("permission-denied", "You are not a member of this room.");
    }
}

function blockedRef(uid, otherUid) {
    return db.collection("users").doc(uid).collection("blockedUsers").doc(otherUid);
}

function hasUnsafeLanguage(text) {
    return abusiveLanguagePattern.test(text) ||
        abusiveBanglaWords.some(word => text.toLowerCase().includes(word));
}

exports.createOnlineRoom = onCall({ region, maxInstances: 10 }, async request => {
    const uid = requireUser(request);
    const { gameId, level } = request.data || {};
    if (!allowedGames.has(gameId) || !Number.isInteger(level) || level < 1 || level > 10) {
        throw new HttpsError("invalid-argument", "Game or level is invalid.");
    }

    for (let attempt = 0; attempt < 6; attempt += 1) {
        const roomCode = generateRoomCode();
        const roomRef = getRoomRef(roomCode);
        const created = await db.runTransaction(async transaction => {
            const snapshot = await transaction.get(roomRef);
            if (snapshot.exists) {
                return false;
            }
            transaction.create(roomRef, {
                gameId,
                level,
                seed: randomInt(0, 4294967296),
                hostUid: uid,
                guestUid: null,
                status: "waiting",
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });
            return true;
        });
        if (created) {
            return { roomCode };
        }
    }

    throw new HttpsError("resource-exhausted", "Could not create a room. Try again.");
});

exports.joinOnlineRoom = onCall({ region, maxInstances: 10 }, async request => {
    const uid = requireUser(request);
    const { roomCode, gameId, level } = request.data || {};
    validateRoomCode(roomCode);
    if (!allowedGames.has(gameId) || !Number.isInteger(level) || level < 1 || level > 10) {
        throw new HttpsError("invalid-argument", "Game or level is invalid.");
    }

    const roomRef = getRoomRef(roomCode);
    await db.runTransaction(async transaction => {
        const roomSnapshot = await transaction.get(roomRef);
        if (!roomSnapshot.exists) {
            throw new HttpsError("not-found", "Waiting room was not found.");
        }

        const room = roomSnapshot.data();
        if (room.status !== "waiting" || room.guestUid || room.hostUid === uid) {
            throw new HttpsError("failed-precondition", "This room is no longer available.");
        }
        if (room.gameId !== gameId || room.level !== level) {
            throw new HttpsError("failed-precondition", "Choose the same game and level as the host.");
        }
        if (!room.createdAt || Date.now() - room.createdAt.toMillis() > 2 * 60 * 60 * 1000) {
            throw new HttpsError("failed-precondition", "This room has expired.");
        }

        const callerBlock = await transaction.get(blockedRef(uid, room.hostUid));
        const hostBlock = await transaction.get(blockedRef(room.hostUid, uid));
        if (callerBlock.exists || hostBlock.exists) {
            throw new HttpsError("permission-denied", "This room is unavailable.");
        }

        transaction.update(roomRef, {
            guestUid: uid,
            status: "playing",
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });
    });

    return { joined: true };
});

exports.sendRoomMessage = onCall({ region, maxInstances: 10 }, async request => {
    const uid = requireUser(request);
    const { roomCode, text: rawText } = request.data || {};
    validateRoomCode(roomCode);
    if (typeof rawText !== "string") {
        throw new HttpsError("invalid-argument", "Message is required.");
    }
    const text = rawText.trim();
    if (!text || text.length > 180 || unsafeChatPattern.test(text) || hasUnsafeLanguage(text)) {
        throw new HttpsError("invalid-argument", "Message did not pass chat safety checks.");
    }

    const roomRef = getRoomRef(roomCode);
    const messageRef = roomRef.collection("messages").doc();
    const rateLimitRef = roomRef.collection("chatLimits").doc(uid);
    await db.runTransaction(async transaction => {
        const roomSnapshot = await transaction.get(roomRef);
        if (!roomSnapshot.exists) {
            throw new HttpsError("not-found", "Room was not found.");
        }
        const room = roomSnapshot.data();
        assertRoomMember(room, uid);
        if (room.status !== "playing") {
            throw new HttpsError("failed-precondition", "Chat is closed for this room.");
        }

        const otherUid = room.hostUid === uid ? room.guestUid : room.hostUid;
        const callerBlock = await transaction.get(blockedRef(uid, otherUid));
        const otherBlock = await transaction.get(blockedRef(otherUid, uid));
        if (callerBlock.exists || otherBlock.exists) {
            throw new HttpsError("permission-denied", "Chat is unavailable.");
        }

        const rateSnapshot = await transaction.get(rateLimitRef);
        const now = Date.now();
        const rateData = rateSnapshot.exists ? rateSnapshot.data() : {};
        const windowStart = Number(rateData.windowStart) || now;
        const count = now - windowStart >= 10000 ? 0 : (Number(rateData.count) || 0);
        if (count >= 5) {
            throw new HttpsError("resource-exhausted", "Please wait before sending another message.");
        }

        transaction.create(messageRef, {
            senderUid: uid,
            text,
            createdAt: admin.firestore.FieldValue.serverTimestamp()
        });
        transaction.set(rateLimitRef, {
            windowStart: count === 0 ? now : windowStart,
            count: count + 1
        });
    });

    return { sent: true };
});

exports.reportRoomPlayer = onCall({ region, maxInstances: 10 }, async request => {
    const uid = requireUser(request);
    const { roomCode, targetUid } = request.data || {};
    validateRoomCode(roomCode);
    if (typeof targetUid !== "string" || !targetUid || targetUid === uid) {
        throw new HttpsError("invalid-argument", "Player selection is invalid.");
    }

    const roomRef = getRoomRef(roomCode);
    const roomSnapshot = await roomRef.get();
    if (!roomSnapshot.exists) {
        throw new HttpsError("not-found", "Room was not found.");
    }
    const room = roomSnapshot.data();
    assertRoomMember(room, uid);
    if (room.hostUid !== targetUid && room.guestUid !== targetUid) {
        throw new HttpsError("invalid-argument", "Player is not part of this room.");
    }

    const reportRef = db.collection("onlineRoomReports")
        .doc(`${roomCode}_${uid}_${targetUid}`);
    await reportRef.create({
        roomCode,
        reporterUid: uid,
        targetUid,
        createdAt: admin.firestore.FieldValue.serverTimestamp()
    }).catch(error => {
        if (error.code === 6 || error.code === "already-exists") {
            throw new HttpsError("failed-precondition", "This player was already reported for this match.");
        }
        throw error;
    });
    return { reported: true };
});

exports.blockRoomPlayer = onCall({ region, maxInstances: 10 }, async request => {
    const uid = requireUser(request);
    const { roomCode, targetUid } = request.data || {};
    validateRoomCode(roomCode);
    if (typeof targetUid !== "string" || !targetUid || targetUid === uid) {
        throw new HttpsError("invalid-argument", "Player selection is invalid.");
    }

    const roomSnapshot = await getRoomRef(roomCode).get();
    if (!roomSnapshot.exists) {
        throw new HttpsError("not-found", "Room was not found.");
    }
    const room = roomSnapshot.data();
    assertRoomMember(room, uid);
    if (room.hostUid !== targetUid && room.guestUid !== targetUid) {
        throw new HttpsError("invalid-argument", "Player is not part of this room.");
    }

    await blockedRef(uid, targetUid).set({
        createdAt: admin.firestore.FieldValue.serverTimestamp()
    });
    return { blocked: true };
});

exports.cancelOnlineRoom = onCall({ region, maxInstances: 10 }, async request => {
    const uid = requireUser(request);
    const { roomCode } = request.data || {};
    validateRoomCode(roomCode);
    const roomRef = getRoomRef(roomCode);
    await db.runTransaction(async transaction => {
        const snapshot = await transaction.get(roomRef);
        if (!snapshot.exists) {
            throw new HttpsError("not-found", "Room was not found.");
        }
        const room = snapshot.data();
        if (room.hostUid !== uid || room.status !== "waiting") {
            throw new HttpsError("failed-precondition", "Only the host can cancel a waiting room.");
        }
        transaction.update(roomRef, {
            status: "cancelled",
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });
    });
    return { cancelled: true };
});

exports.leaveOnlineRoom = onCall({ region, maxInstances: 10 }, async request => {
    const uid = requireUser(request);
    const { roomCode } = request.data || {};
    validateRoomCode(roomCode);
    const roomRef = getRoomRef(roomCode);
    const memberRef = roomRef.collection("members").doc(uid);
    await db.runTransaction(async transaction => {
        const roomSnapshot = await transaction.get(roomRef);
        if (!roomSnapshot.exists) {
            return;
        }
        const room = roomSnapshot.data();
        assertRoomMember(room, uid);
        if (room.status !== "playing") {
            return;
        }
        const memberSnapshot = await transaction.get(memberRef);
        const member = memberSnapshot.exists ? memberSnapshot.data() : {};
        transaction.set(memberRef, {
            score: Number.isInteger(member.score) ? member.score : 0,
            completedTask: Number.isInteger(member.completedTask) ? member.completedTask : 0,
            finished: true,
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        }, { merge: true });
        transaction.update(roomRef, {
            status: "finished",
            finishReason: "player_left",
            leftUid: uid,
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });
    });
    return { left: true };
});

exports.finishOnlineRoom = onCall({ region, maxInstances: 10 }, async request => {
    const uid = requireUser(request);
    const { roomCode } = request.data || {};
    validateRoomCode(roomCode);
    const roomRef = getRoomRef(roomCode);
    await db.runTransaction(async transaction => {
        const roomSnapshot = await transaction.get(roomRef);
        if (!roomSnapshot.exists) {
            throw new HttpsError("not-found", "Room was not found.");
        }
        const room = roomSnapshot.data();
        assertRoomMember(room, uid);
        if (room.status !== "playing") {
            return;
        }

        const hostMember = await transaction.get(roomRef.collection("members").doc(room.hostUid));
        const guestMember = await transaction.get(roomRef.collection("members").doc(room.guestUid));
        if (hostMember.exists && guestMember.exists &&
            hostMember.data().finished === true && guestMember.data().finished === true) {
            transaction.update(roomRef, {
                status: "finished",
                finishReason: "complete",
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });
        }
    });
    return { finished: true };
});
