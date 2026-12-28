import {execFileSync} from 'node:child_process'
import {existsSync, readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const git = (...args) => execFileSync('git',args,{encoding:'utf8'}).trim()
const args=process.argv.slice(2)
const approvedPublic=args.at(-1)==='--public'
if(approvedPublic)args.pop()
const [message,tag]=args
const branch = git('branch','--show-current')
assert(branch && message && !message.startsWith('-') || (branch && message === '--push'))
if(tag) assert(branch==='main' && /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(tag))
const repo='trishampaltp-wq/terrain-beyond-the-road'
const url='https://github.com/'+repo+'.git'
assert(git('remote','get-url','--push','--all','origin')===url)
assert(git('remote','get-url','origin')===url)
async function checkVisibility(){
  if(approvedPublic){
    const res=await fetch('https://api.github.com/repos/'+repo,{redirect:'error'})
    assert(res.ok,'Unable to check public repository')
    const data=await res.json()
    assert(data.full_name===repo && data.private===false && data.visibility==='public')
    return
  }
  const auth=execFileSync('git',['-c','credential.interactive=false','credential','fill'],{
    input:'protocol=https\nhost=github.com\nusername=trishampaltp-wq\n\n',encoding:'utf8',stdio:['pipe','pipe','ignore']
  }).match(/^password=(.+)$/m)
  if(!auth) throw Error('GitHub sign-in required')
  const res=await fetch('https://api.github.com/repos/'+repo,{redirect:'error',headers:{Authorization:'Bearer '+auth[1]}})
  if(!res.ok) throw Error('Cannot confirm GitHub visibility')
  const data=await res.json()
  assert(data.private===true && data.visibility==='private' && data.full_name===repo)
}
if(message!=='--push'){
  const files=git('diff','--cached','--name-only').split('\n')
  for(const f of ['CHANGELOG.md','PROGRESS.md']){
    assert(files.includes(f) && (!tag || readFileSync(f,'utf8').includes(tag)), 'Update both logs')
  }
  git('diff','--cached','--check')
  if(files.some(f=>/(^|\/)(node_modules|dist|build|\.env.*|credentials.*|secrets.*|.*\.(key|pem|pfx))($|\/)/i.test(f))) throw Error('Review staged paths')
  const added=git('diff','--cached','-U0').split('\n').filter(l=>l.startsWith('+')).join('\n')
  if(/github_pat_\w{20}|gh[pousr]_\w{20}|-----BEGIN [\w ]*PRIVATE KEY-----|(?:password|api_key|secret)\s*[:=]\s*["'][^"']{8}/i.test(added)) throw Error('Possible secret')
  function clean(){assert(!git('diff','--name-only') && !git('ls-files','--others','--exclude-standard'),'Review unstaged files')}
  clean()
  if(existsSync('package.json')){
    const scripts=JSON.parse(readFileSync('package.json')).scripts
    assert(scripts?.test && scripts.build,'Configure build and test first')
    for(const task of ['lint','typecheck','test','build']) if(scripts[task]) execFileSync('npm',['run',task],{shell:true,stdio:'inherit'})
  }else assert(!git('ls-files','src',':!src/.gitkeep'),'Configure game validation first')
  clean()
  if(tag) assert(!git('tag','--list',tag))
  git('commit','-m',message)
  if(tag) git('tag','-a',tag,'-m',message)
}
const hash=git('rev-parse','HEAD')
const head='refs/heads/'+branch
const ref='refs/tags/'+tag
if(tag) assert(git('rev-parse',ref+'^{commit}')===hash)
await checkVisibility()
git('push','--atomic','-u','origin',head,...(tag?[ref]:[]))
const remote=git('ls-remote','origin',head,...(tag?[ref,ref+'^{}']:[])).split('\n')
assert(remote.includes(hash+'\t'+head))
if(tag) assert(remote.includes(hash+'\t'+ref+'^{}') && remote.includes(git('rev-parse',ref)+'\t'+ref))
await checkVisibility()
console.log(approvedPublic?'Verified public backup':'Verified private backup',branch,hash,tag||'')
