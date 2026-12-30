import { initializeApp } from "firebase/app";
import {
  getAuth,
  connectAuthEmulator,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
} from "firebase/auth";
import {
  getDoc,
  getFirestore,
  connectFirestoreEmulator,
  doc,
  onSnapshot,
} from "firebase/firestore";
import {
  getFunctions,
  connectFunctionsEmulator,
  httpsCallable,
} from "firebase/functions";
import type { Save } from "./functions/game";
const live = import.meta.env.VITE_TARGET === "live";
const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
if (live && !apiKey) throw Error("Firebase 웹 API 키를 설정하세요.");
const app = initializeApp(
  live
    ? {
        apiKey,
        projectId: "risingstar-43d12",
        authDomain: "risingstar-43d12.firebaseapp.com",
        storageBucket: "risingstar-43d12.firebasestorage.app",
        messagingSenderId: "235661761948",
        appId: "1:235661761948:web:738d5790a79ca122fa3c59",
      }
    : {
        projectId: "demo-risingstar",
        apiKey: "demo-key",
        authDomain: "demo-risingstar.firebaseapp.com",
      },
);
const auth = getAuth(app),
  db = getFirestore(app),
  functions = getFunctions(app, "asia-northeast3");
if (!live) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  connectFunctionsEmulator(functions, "127.0.0.1", 5001);
}
export const send = httpsCallable(functions, "manageClub");
export const logout = () => auth.signOut();
export const google = () => signInWithPopup(auth, new GoogleAuthProvider());
export const email = (create: boolean, id: string, pw: string) =>
  (create ? createUserWithEmailAndPassword : signInWithEmailAndPassword)(
    auth,
    id,
    pw,
  );
export function watch(
  update: (state: Save | null | undefined, login: boolean) => void,
  fail: (e: Error) => void,
) {
  let stop = () => {};
  const off = auth.onAuthStateChanged((user) => {
    stop();
    update(undefined, !!user);
    if (user)
      stop = onSnapshot(
        doc(db, "saves", user.uid),
        { includeMetadataChanges: true },
        (snap) => {
          if (!snap.metadata.fromCache)
            update((snap.data() as Save) ?? null, true);
        },
        fail,
      );
  }, fail);
  return () => {
    stop();
    off();
  };
}

export const ops = httpsCallable(functions, "operations");

export const bulletin = httpsCallable<
  void,
  {
    notice: string;
    maintenance: boolean;
    rules: typeof import("./functions/live").defaults;
    mail: { id: string; amount: number; title: string; until: number } | null;
  }
>(functions, "bulletin");

export async function season(year: number) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw Error("로그인 필요");
  return (
    await getDoc(doc(db, "saves", uid, "seasons", String(year)))
  ).data() as import("./functions/front").Archive | undefined;
}
