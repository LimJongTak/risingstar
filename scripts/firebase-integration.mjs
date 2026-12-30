import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {initializeApp,deleteApp} from 'firebase/app';
import {getAuth,connectAuthEmulator,createUserWithEmailAndPassword} from 'firebase/auth';
import {getFirestore,connectFirestoreEmulator,doc,collection,getDocFromServer,getDocsFromServer,setDoc,terminate} from 'firebase/firestore';
import {getFunctions,connectFunctionsEmulator,httpsCallable} from 'firebase/functions';

const clients=['owner','other'].map(name=>{
 const app=initializeApp({projectId:'demo-risingstar',apiKey:'demo-key'},name);
 const auth=getAuth(app),db=getFirestore(app),fn=getFunctions(app,'asia-northeast3');
 connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});
 connectFirestoreEmulator(db,'127.0.0.1',8080);
 connectFunctionsEmulator(fn,'127.0.0.1',5001);
 return {app,auth,db,play:httpsCallable(fn,'manageClub'),ops:httpsCallable(fn,'operations')};
});
const [a,b]=clients,denied={code:'permission-denied'};
try {
 await assert.rejects(a.play({type:'start'}),{code:'functions/unauthenticated'});
 await Promise.all(clients.map(c=>createUserWithEmailAndPassword(c.auth,`${randomUUID()}@example.org`,randomUUID())));
 const uid=a.auth.currentUser.uid,ref=doc(a.db,'saves',uid);
 const state=async()=>(await getDocFromServer(ref)).data();
 await a.play({type:'start',team:0,name:'테스트구단'});
 const initial=await state();
 assert.equal(initial.players.length,17);
 await assert.rejects(getDocFromServer(doc(b.db,'saves',uid)),denied);
 await assert.rejects(getDocsFromServer(collection(a.db,'saves')),denied);
 await assert.rejects(setDoc(ref,{funds:0}),denied);
 await assert.rejects(setDoc(doc(a.db,'operations','live'),{maintenance:true}),denied);
 await assert.rejects(a.ops({cmd:'status'}),{code:'functions/permission-denied'});
 const claim=()=>a.play({type:'daily',rev:initial.rev});
 const results=await Promise.allSettled([claim(),claim()]);
 assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
 const after=await state();
 assert.equal(after.funds,initial.funds+100);
 assert.equal(after.rev,initial.rev+1);
 await assert.rejects(a.play({type:'daily',rev:after.rev}),{code:'functions/failed-precondition'});
 assert.equal((await state()).funds,after.funds);
 console.log('PASS: account isolation, write rules, admin denial, concurrent and replayed daily claims');
} finally {
 await Promise.all(clients.map(async c=>{await terminate(c.db);await deleteApp(c.app)}));
}
