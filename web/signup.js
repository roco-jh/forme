(()=>{
const $=id=>document.getElementById(id);
function nextPage(){try{const value=new URLSearchParams(location.search).get('next')||'/';if(!value.startsWith('/')||value.startsWith('//')||/[\\\u0000-\u0020]/.test(value))return '/';const u=new URL(value,location.origin);return u.origin===location.origin&&['/','/browse','/fitting-room','/photo-search','/saved','/partners'].includes(u.pathname)?(u.pathname+u.search).slice(0,2048):'/';}catch{return '/';}}
const next=nextPage(),returnTo='/signup?next='+encodeURIComponent(next);
$('signupConnectLink').href='/signin-with-chatgpt?return_to='+encodeURIComponent(returnTo);
$('signupStart').href=next;$('signupLogin').href='/account?next='+encodeURIComponent(next);
function done(member){$('signupForm').hidden=true;$('signupConnect').hidden=true;$('signupDone').hidden=false;$('signupMemberName').textContent=member.nickname;$('signupStatus').textContent='포르메 회원 등록이 완료되어 있어요.';}
async function init(){
 $('signupRetry').hidden=true;$('signupStatus').textContent='계정 연결 상태를 확인하고 있어요.';
 try{
  const account=await fetch('/api/account',{credentials:'same-origin',cache:'no-store'});if(!account.ok)throw Error('계정 상태를 확인하지 못했어요. 다시 시도해 주세요.');
  const {user}=await account.json();if(!user){$('signupStatus').textContent='ChatGPT 계정을 연결한 뒤 닉네임을 등록해 주세요.';return;}
  document.querySelectorAll('.account-link').forEach(a=>a.textContent='내 계정');$('signupConnect').hidden=true;$('signupEmail').textContent=user.email;
  const response=await fetch('/api/membership',{credentials:'same-origin',cache:'no-store'}),data=await response.json();if(!response.ok)throw Error(data.error||'회원 정보를 확인하지 못했어요.');
  if(data.member){done(data.member);return;}
  $('signupForm').hidden=false;$('signupStatus').textContent='사용할 닉네임을 정하면 가입이 완료돼요.';
 }catch(error){$('signupStatus').textContent=error.message;$('signupRetry').hidden=false;}
}
$('signupRetry').onclick=init;
$('signupForm').onsubmit=async event=>{
 event.preventDefault();const button=$('signupSubmit');if(button.disabled)return;button.disabled=true;$('signupStatus').textContent='회원 정보를 저장하고 있어요.';
 try{
  const response=await fetch('/api/membership',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({nickname:$('signupNickname').value})}),data=await response.json();
  if(!response.ok||!data.member?.nickname)throw Error(data.error||'가입을 완료하지 못했어요. 다시 시도해 주세요.');
  done(data.member);$('signupStatus').textContent='가입이 완료됐어요. 포르메를 시작해 보세요.';
 }catch(error){$('signupStatus').textContent=error.message;}finally{button.disabled=false;}
};init();
})();
