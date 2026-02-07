import { initializeApp } from "firebase/app";
import { getDatabase, ref, set, push } from "firebase/database";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import dotenv from "dotenv";
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, '../.env') });

const firebaseConfig = {
    apiKey: process.env.VITE_FIREBASE_API_KEY,
    authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
    databaseURL: process.env.VITE_FIREBASE_DATABASE_URL,
    projectId: process.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.VITE_FIREBASE_APP_ID
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const auth = getAuth(app);

const teamsData = [
    {
        name: "ELITE FC",
        shortName: "ELITE",
        players: ["Cheriyappu (M)", "Linshad (C)", "Ranjith (K)", "Mahroof", "Fasmir", "Shanu", "Hafis", "Manu Kt", "Farsin"]
    },
    {
        name: "MIYAMI FC",
        shortName: "MIYAMI",
        players: ["Bichanu (M)", "Lavesh (C)", "Muneer (K)", "Fazil", "Riyas", "Bapputty", "Noushad", "Hisham", "Alikoya"]
    },
    {
        name: "UNITED FC",
        shortName: "UNITED",
        players: ["Kuttymon (M)", "Kuttan (C)", "Shamir (K)", "Haneefa", "Munavir kuttymon", "Musawir", "Rabeeh", "Kunjimon", "Shahin", "Rafi"]
    },
    {
        name: "SOCCER BOYS",
        shortName: "SOCCER B",
        players: ["Bappu (M)", "Sanu (C)", "Sainu (K)", "Kabeer", "Manu T K L", "Anas Pk", "Dilshad", "Hakku", "Bicha"]
    },
    {
        name: "TALENT FC",
        shortName: "TALENT",
        players: ["Abdulla (M)(K)", "Safvan (C)", "Rajesh", "Munavir vkd", "Fuhad", "Shihab", "Mirshad", "Mahsoom", "Muneeb", "Kunja"]
    },
    {
        name: "MALLORCA FC",
        shortName: "MALLORCA",
        players: ["Shaji (M)", "Fayis (C)", "Sahad (K)", "Jishnu", "Kuttan", "Musthafa", "Adil", "Subin", "Bavu"]
    }
];

const fixtures = [
    ["SOCCER BOYS", "UNITED FC"],
    ["MIYAMI FC", "TALENT FC"],
    ["ELITE FC", "MALLORCA FC"],
    ["SOCCER BOYS", "MIYAMI FC"],
    ["UNITED FC", "TALENT FC"],
    ["ELITE FC", "SOCCER BOYS"],
    ["MALLORCA FC", "MIYAMI FC"],
    ["TALENT FC", "ELITE FC"],
    ["UNITED FC", "MALLORCA FC"],
    ["SOCCER BOYS", "TALENT FC"],
    ["ELITE FC", "MIYAMI FC"],
    ["SOCCER BOYS", "MALLORCA FC"],
    ["UNITED FC", "ELITE FC"],
    ["TALENT FC", "MALLORCA FC"],
    ["MIYAMI FC", "UNITED FC"]
];

async function populate() {
    const email = process.argv[2];
    const password = process.argv[3];

    if (!email || !password) {
        console.error("Usage: node scripts/populate-data.js <admin-email> <admin-password>");
        process.exit(1);
    }

    try {
        console.log(`Attempting to sign in as ${email}...`);
        await signInWithEmailAndPassword(auth, email, password);
        console.log("Successfully authenticated!");

        console.log("Starting data population...");

        // 1. Clear existing data
        console.log("Clearing existing teams and matches...");
        await set(ref(db, 'teams'), null);
        await set(ref(db, 'matches'), null);

        const teamNameToId = {};
        const teamsRef = ref(db, 'teams');

        // 2. Insert Teams and Players
        for (const teamInfo of teamsData) {
            const newTeamRef = push(teamsRef);
            const teamId = newTeamRef.key;
            teamNameToId[teamInfo.name] = teamId;

            const players = {};
            for (const playerName of teamInfo.players) {
                const playerRef = push(ref(db, `teams/${teamId}/players`));
                const playerId = playerRef.key;
                players[playerId] = {
                    id: playerId,
                    name: playerName,
                    goals: 0,
                    assists: 0
                };
            }

            await set(newTeamRef, {
                id: teamId,
                name: teamInfo.name,
                shortName: teamInfo.shortName,
                players: players,
                stats: { played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, gd: 0, points: 0 }
            });
            console.log(`Added team: ${teamInfo.name}`);
        }

        // 3. Insert Matches
        const matchesRef = ref(db, 'matches');

        const schedule = [
            // Day 1: Jan 30, 2026
            "2026-01-30T17:00:00",
            "2026-01-30T17:35:00",
            "2026-01-30T18:45:00",
            "2026-01-30T19:20:00",
            "2026-01-30T19:55:00",
            "2026-01-30T20:30:00",
            "2026-01-30T21:05:00",
            "2026-01-30T21:40:00",
            "2026-01-30T22:15:00",
            "2026-01-30T22:50:00",
            // Day 2: Jan 31, 2026
            "2026-01-31T17:00:00",
            "2026-01-31T17:35:00",
            "2026-01-31T18:45:00",
            "2026-01-31T19:20:00",
            "2026-01-31T19:55:00"
        ];

        for (let i = 0; i < fixtures.length; i++) {
            const [homeName, awayName] = fixtures[i];
            const homeTeamId = teamNameToId[homeName];
            const awayTeamId = teamNameToId[awayName];

            if (!homeTeamId || !awayTeamId) {
                console.error(`Could not find team IDs for ${homeName} or ${awayName}`);
                continue;
            }

            // Default to now if we run out of scheduled times (though we shouldn't with 15 fixtures and 15 slots)
            const scheduledTime = schedule[i] ? new Date(schedule[i]).getTime() : Date.now();

            const newMatchRef = push(matchesRef);
            await set(newMatchRef, {
                id: newMatchRef.key,
                type: 'league',
                homeTeamId: homeTeamId,
                awayTeamId: awayTeamId,
                status: 'scheduled',
                score: { home: 0, away: 0 },
                startTime: scheduledTime
            });
            console.log(`Scheduled Match ${String(i + 1).padStart(2, '0')}: ${homeName} vs ${awayName} at ${new Date(scheduledTime).toLocaleString()}`);
        }

        console.log("Data population completed successfully!");
        process.exit(0);
    } catch (error) {
        console.error("Error:", error.message);
        process.exit(1);
    }
}

populate();
