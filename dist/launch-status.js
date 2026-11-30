COPY.adminLink=['Vault admin ↗','金库管理 ↗','金庫管理 ↗','금고 관리 ↗'];
document.addEventListener('DOMContentLoaded',()=>{
 const nav=document.querySelector('header nav');if(nav){const a=document.createElement('a');a.href='vault-admin.html';a.textContent=tr('adminLink');a.dataset.copy='adminLink';a.className='vault-admin-link';nav.append(a);}
});
