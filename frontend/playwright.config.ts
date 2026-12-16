import {defineConfig} from '@playwright/test'
export default defineConfig({webServer:{command:'npm run start',url:'http://127.0.0.1:3000',reuseExistingServer:true},use:{baseURL:'http://127.0.0.1:3000',channel:process.platform==='win32'?'msedge':undefined,viewport:{width:390,height:844}}})
