import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import {readdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

// Generate a complete, versioned list after Vite has hashed the JS and CSS.
function offlineBoard() {
  return {
    name:'offline-board',
    apply:'build',
    closeBundle() {
      const files = readdirSync('dist',{recursive:true,withFileTypes:true})
        .filter(f => f.isFile() && f.name !== 'sw.js')
        .map(f => (f.parentPath + '/' + f.name).replaceAll('\\','/').split('dist/').pop()).sort()
      const template = readFileSync('worker.template.txt','utf8')
      const hash = createHash('sha256').update(template)
      files.forEach(file => hash.update(file).update(readFileSync('dist/' + file)))
      writeFileSync('dist/sw.js',template.replace('__VERSION__',hash.digest('hex').slice(0,16))
        .replace('__FILES__',JSON.stringify(files.map(f => '/' + f))))
    }
  }
}
const proxy = {'/api':'http://127.0.0.1:3001'}
export default defineConfig({plugins:[react(),offlineBoard()],server:{proxy},preview:{proxy}})
