const sidebar=document.getElementById('portal-sidebar');
const sidebarButton=document.getElementById('portal-sidebar-toggle');
const sidebarKey='teacherTilesPortalSidebarCollapsed';
function showSidebar(expanded){
  sidebar.hidden=!expanded;
  sidebarButton.setAttribute('aria-expanded',String(expanded));
  const label=expanded?'Collapse sidebar':'Expand sidebar';
  sidebarButton.title=label;
  sidebarButton.setAttribute('aria-label',label);
}
try{showSidebar(localStorage.getItem(sidebarKey)!=='true');}catch{}
sidebarButton.onclick=()=>{
  const expand=sidebar.hidden;
  showSidebar(expand);
  try{localStorage.setItem(sidebarKey,String(!expand));}catch{}
  if(expand && matchMedia('(max-width:700px)').matches)sidebar.scrollIntoView({block:'start'});
};
