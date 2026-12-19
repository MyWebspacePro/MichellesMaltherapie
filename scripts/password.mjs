import {init,setPassword} from '../src/lib/store.mjs'
let password=''
for await(const chunk of process.stdin)password+=chunk
init()
setPassword(password.trim())
console.log('Zugang eingerichtet')
