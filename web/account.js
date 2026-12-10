(()=>{
function destination(value){
 try{
  if(!value||!value.startsWith('/')||value.startsWith('//')||/[\\\u0000-\u0020]/.test(value))return '/';
  const url=new URL(value,location.origin);
  const paths=['/','/index.html','/browse','/browse.html','/fitting-room','/fitting.html','/photo-search','/today','/today.html','/saved','/saved.html','/partners','/partners.html'];
  return url.origin===location.origin&&paths.includes(url.pathname)?(url.pathname+url.search).slice(0,2048):'/';
 }catch{return '/';}
}
const returnTo=destination(new URLSearchParams(location.search).get('next'));
const signIn=document.getElementById('accountSignIn'),start=document.getElementById('accountStart');
if(signIn)signIn.href='/signin-with-chatgpt?return_to='+encodeURIComponent(returnTo);
if(start)start.href=returnTo;
document.querySelectorAll('.account-signup-link').forEach(link=>link.href='/signup?next='+encodeURIComponent(returnTo));
async function init(){
 try{
  const response=await fetch('/api/account',{credentials:'same-origin',cache:'no-store'});if(!response.ok)throw Error();
  const {user}=await response.json();document.querySelectorAll('.account-link').forEach(link=>link.textContent=user?'내 계정':'가입·로그인');
  const status=document.getElementById('accountStatus');if(!status)return;
  status.textContent=user?'로그인되어 있어요. 포르메를 시작해 보세요.':'로그인하고 나만의 스타일을 찾아보세요.';
  document.getElementById('accountSignedIn').hidden=!user;document.getElementById('accountSignedOut').hidden=!!user;
  if(user){document.getElementById('accountName').textContent=user.name||'FORME 회원';document.getElementById('accountEmail').textContent=user.email||'이메일 미제공';
   try{const profile=await fetch('/api/membership',{credentials:'same-origin',cache:'no-store'});if(profile.ok){const {member}=await profile.json();if(member){document.getElementById('accountMembership').hidden=false;document.getElementById('accountNickname').textContent=member.nickname;document.getElementById('accountJoin').hidden=true;}}}catch{}
  }
 }catch{const status=document.getElementById('accountStatus');if(status)status.textContent='로그인 상태를 확인하지 못했어요. 아래 버튼으로 다시 로그인할 수 있어요.';}
}init();
})();
