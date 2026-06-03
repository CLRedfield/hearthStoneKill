// Replace this with your own Firebase project config.
// Realtime Database multiplayer also requires databaseURL to be filled in.
const firebaseConfig = {
    apiKey: "AIzaSyAVXLcXI4UowNLAJPW2V1v9ycdXfEadHSU",
    authDomain: "project-6663045726406403667.firebaseapp.com",
    databaseURL: "https://project-6663045726406403667-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "project-6663045726406403667",
    storageBucket: "project-6663045726406403667.firebasestorage.app",
    messagingSenderId: "901298595323",
    appId: "1:901298595323:web:9764ec9e1080ad07d9175e"
};

if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}

window.database = firebase.database();
window.firebaseAuth = typeof firebase.auth === "function" ? firebase.auth() : null;
window.firebaseSession = { user: window.firebaseAuth ? window.firebaseAuth.currentUser : null, error: null };

let firebaseReadyPromise = null;

window.ensureFirebaseReady = function ensureFirebaseReady() {
    if (!window.firebaseAuth) {
        return Promise.resolve(window.firebaseSession);
    }
    if (window.firebaseAuth.currentUser) {
        window.firebaseSession.user = window.firebaseAuth.currentUser;
        window.firebaseSession.error = null;
        return Promise.resolve(window.firebaseSession);
    }
    if (!firebaseReadyPromise) {
        firebaseReadyPromise = window.firebaseAuth.signInAnonymously()
            .then((credential) => {
                window.firebaseSession.user = credential.user || window.firebaseAuth.currentUser;
                window.firebaseSession.error = null;
                return window.firebaseSession;
            })
            .catch((error) => {
                window.firebaseSession.error = error;
                return window.firebaseSession;
            })
            .finally(() => {
                if (!window.firebaseSession.user) {
                    firebaseReadyPromise = null;
                }
            });
    }
    return firebaseReadyPromise;
};

void window.ensureFirebaseReady();
