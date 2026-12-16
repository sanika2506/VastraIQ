import {randomBytes} from 'node:crypto'
import {writeFileSync} from 'node:fs'
writeFileSync('.env','DB_PASSWORD='+randomBytes(24).toString('hex')+'\nDATA_KEY='+randomBytes(32).toString('base64url')+'=\n',{flag:'wx'})

