// ===== Firebase 연결 =====
// Firebase 버전을 바꿀 땐 아래 주소 세 줄의 숫자만 바꾸면 돼요.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

// 다른 파일에서 쓰는 Firebase 기능들을 여기서 한 번에 내보냄
export { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
         signOut, deleteUser, EmailAuthProvider, reauthenticateWithCredential } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
export { ref, get, set, update, remove, onValue, onChildAdded, onChildRemoved, push, query,
         orderByChild, startAt, endAt, limitToFirst, limitToLast,
         onDisconnect, runTransaction, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

// 인혁님 프로젝트 설정
const firebaseConfig = {
  apiKey: "AIzaSyDHQA1oJPhBO7920XlxQXjQWO1QnNZNljA",
  authDomain: "wol-lu0830-65293.firebaseapp.com",
  databaseURL: "https://wol-lu0830-65293-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "wol-lu0830-65293",
  storageBucket: "wol-lu0830-65293.firebasestorage.app",
  messagingSenderId: "305064987645",
  appId: "1:305064987645:web:edaa4c44338cc232f76794"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getDatabase(app);
