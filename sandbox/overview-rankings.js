import {createUserCard} from './user-card.js';
import {node} from './overview-chart.js?v=20261119-insights2';
import {loadTileCatalog,tileIcon} from '../tiles/shared/tile-catalog.js?v=20261020-ui-fixes';

const shortDate = new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',year:'numeric'});
const numbers = new Intl.NumberFormat();
export function createRankings(panel, loadTopActive) {
  panel.append(node('h2','','Usage Rankings'));
  function group(title) {
    const section = node('section','overview-rank-group');
    section.append(node('h3','',title));
    panel.append(section);
    return section;
  }
  const active = group('Most Active Users'), newest = group('Newest Users'), tiles = group('Most Used Tiles');
  const descriptions = {
    total:'Ranked by total estimated active time, highest first.',
    regular:'Balances total active time and active days, favoring people who have used the app recently.'
  };
  let sort = 'total';
  const sortControls = [];
  function sorting() {
    const group = node('div','overview-segments overview-rank-sort');
    group.setAttribute('role','group');
    group.setAttribute('aria-label','Most Active Users Sort');
    for (const [value,label] of [['total','Total Activity'],['regular','Regular Activity']]) {
      const button = node('button','',label);
      button.type = 'button'; button.dataset.sort = value;
      button.setAttribute('aria-pressed',String(sort === value));
      button.onclick = () => {
        sort = value;
        renderActive();
        if (sort === 'regular' || users.dialog.open) void loadUsers();
      };
      group.append(button);
    }
    sortControls.push(group);
    return group;
  }
  const activeNote = node('p','overview-context',descriptions.total);
  const activeList = node('div'), tileList = node('div');
  active.append(sorting(),activeNote,activeList);
  const tileNote = node('p','overview-context');
  tiles.append(tileNote,tileList);

  function rankingDialog(section,label,title,description,onOpen) {
    const link = node('button','overview-rank-more',label);
    link.type = 'button';
    link.setAttribute('aria-haspopup','dialog');
    const arrow = node('span','','→');
    arrow.setAttribute('aria-hidden','true');
    link.append(arrow);
    section.append(link);

    const dialog = node('dialog','overview-ranking-dialog');
    dialog.setAttribute('aria-label',title);
    const heading = node('div','overview-dialog-heading');
    const close = node('button','overview-rank-close','×');
    close.type = 'button';
    close.setAttribute('aria-label','Close '+title);
    close.onclick = () => dialog.close();
    heading.append(node('h2','',title),close);
    const content = node('div');
    const note = node('p','overview-context',description);
    dialog.append(heading,note,content);
    panel.append(dialog);
    link.onclick = () => { dialog.showModal(); onOpen?.(); };
    return {link,dialog,content,note};
  }
  const users = rankingDialog(active,'View Top 50','Top 50 Most Active Users',activeNote.textContent,loadUsers);
  const topTiles = rankingDialog(tiles,'View Top 20','Top 20 Most Used Tiles','Tiles on open boards, sampled every five minutes while the board is visible. Reopened boards count too.');
  users.note.before(sorting());
  const scope = node('p','overview-context overview-ranking-scope');
  scope.textContent = 'Regular Activity compares the 50 leaders in total activity with the 50 most recently active accounts. It uses existing check-ins, not a daily streak or a full history of recent hours.';
  users.content.before(scope);
  const status = node('p','overview-context');
  status.setAttribute('role','status');
  const retry = node('button','overview-rank-more','Try again');
  retry.type = 'button';
  retry.onclick = loadUsers;
  const userResults = node('div','overview-ranked-users');
  users.content.append(status,retry,userResults);
  let tilesById, fetching, current, empty;
  const cached = new Map(), pending = new Map(), failures = new Set();
  const activeRetry = node('button','overview-rank-more','Try Again');
  activeRetry.type = 'button';activeRetry.hidden = true;activeRetry.onclick = loadUsers;active.append(activeRetry);
  function renderActive() {
    for (const group of sortControls) for (const button of group.children) button.setAttribute('aria-pressed',String(button.dataset.sort === sort));
    activeNote.textContent = descriptions[sort];
    if (sort === 'total' && current?.activePartial) activeNote.textContent += ' Some leading accounts are no longer enabled.';
    users.note.textContent = descriptions[sort];scope.hidden = sort !== 'regular';
    const rows = cached.get(sort);
    const loading = pending.has(sort), failed = failures.has(sort);
    status.textContent = loading ? 'Loading Most Active Users…' : failed ? 'Could not load this ranking.' : '';
    retry.hidden = !failed;activeRetry.hidden = !failed;
    activeList.replaceChildren();
    if (sort === 'regular' && !rows) {
      activeList.replaceChildren(node('p','overview-context',failed ? 'Could not load this ranking.' : current ? 'Loading Most Active Users…' : empty));
    } else userCards(activeList,(rows || current?.active || []).slice(0,3),false);
    userResults.replaceChildren();
    if (rows) userCards(userResults,rows,false);
  }
  async function loadUsers() {
    const requestedSort = sort;
    if (pending.has(requestedSort) || cached.has(requestedSort)) return;
    failures.delete(requestedSort);
    const request = Promise.resolve().then(() => loadTopActive(requestedSort));
    pending.set(requestedSort,request);renderActive();
    try {
      const rows = await request;
      if (pending.get(requestedSort) !== request) return;
      cached.set(requestedSort,rows);
    } catch {
      if (pending.get(requestedSort) !== request) return;
      failures.add(requestedSort);
    } finally {
      if (pending.get(requestedSort) === request) {
        pending.delete(requestedSort);renderActive();
      }
    }
  }
  function tileCards(group, rows) {
    group.querySelector('.overview-rank-list')?.remove();
    const list = node(rows.length ? 'ol' : 'p','overview-rank-list');
    for (const {id,count,recentCount} of rows) {
      const tile = tilesById?.get(id);
      const name = tile?.name || id.replace(/[-_]+/g,' ').replace(/\b\w/g,letter => letter.toUpperCase());
      const card = node('li','overview-tile-card');
      card.append(tileIcon(tile?.icon,tile?.iconText || name.charAt(0)),node('strong','',name));
      const usage = node('span','overview-tile-usage');
      if (current?.tileMetric === 'user-days' && Number.isFinite(recentCount)) {
        usage.textContent = numbers.format(recentCount)+(recentCount===1?' user-day':' user-days')+' in last 7 days';
        usage.title = 'One signed-in account using this tile type on one day = one user-day. Copies, check-ins and reopened boards do not add more that day.';
      } else if (Number.isFinite(recentCount)) {
        usage.textContent = numbers.format(recentCount)+' board observations in last 7 days';
        usage.title = 'Legacy five-minute observations, not unique users or separate uses. Updated tracking requires the new Functions build.';
      } else {
        usage.textContent = 'Usage data pending';
      }
      card.append(usage);
      list.append(card);
    }
    if (!rows.length) list.textContent = empty;
    group.append(list);
  }
  function userCards(group,rows,isNewest) {
    group.querySelector('.overview-user-cards')?.remove();
    const cards=node(rows?.length?'ol':'p','overview-user-cards');
    if (!rows?.length) cards.textContent=empty;
    for (const user of rows || []) {
      const row=node('li'),card=createUserCard({...user,displayName:user.displayName ?? user.name});
      const info=card.querySelector('.user-info');
      const detail=isNewest?'Joined '+shortDate.format(user.createdAt):numbers.format(user.days)+(user.days===1?' active day':' active days');
      info.append(node('small','overview-user-stat',detail));
      if (!isNewest) {
        const ms=user.activeMs;
        const minutes=Number.isFinite(ms)?Math.floor(ms/60000):null;
        const duration=minutes===null?'Awaiting activity':minutes>=60?Math.floor(minutes/60)+' hr '+minutes%60+' min':minutes===0&&ms>0?'<1 min':minutes+' min';
        const time=node('small','overview-user-stat','Est. Active Time · '+duration);
        time.title='Estimated from visible-tab check-ins since time tracking began.';
        info.append(time);
      }
      row.append(card);cards.append(row);
    }
    group.append(cards);
  }
  function renderTiles() {
    const rows = current?.tiles || [];
    const userDays = current?.tileMetric === 'user-days';
    tileNote.textContent = userDays ? 'Active user-days in the last 7 days. Each account counts once per tile per day.' : 'Legacy board observations; repeated check-ins are included.';
    topTiles.note.textContent = tileNote.textContent + (userDays ? ' Uses Eastern calendar days, including today. Measures visible-board presence, not clicks. Updates are batched hourly.' : ' These numbers do not represent unique users.');
    if (userDays) topTiles.note.textContent += ' Legacy observation counts are excluded.';
    tileCards(tileList,rows.slice(0,5));
    tileCards(topTiles.content,rows.slice(0,20));
    topTiles.link.disabled = !rows.length;
  }
  return {render(data,failed,loaded) {
    if (current !== data) {
      if (users.dialog.open) users.dialog.close();
      pending.clear();cached.clear();failures.clear();
      userResults.replaceChildren();
    }
    current = data;
    empty = data ? 'No activity recorded yet.' : failed || loaded ? 'Rankings unavailable.' : 'Awaiting snapshot…';
    if (!data && topTiles.dialog.open) topTiles.dialog.close();
    users.link.disabled = !data;
    renderActive();
    if (data && sort === 'regular') void loadUsers();
    userCards(newest,data?.newest,true);
    renderTiles();
    if (data?.tiles?.length && !tilesById && !fetching) {
      fetching = loadTileCatalog().then(catalog => {
        tilesById = new Map(catalog.tiles.map(tile=>[tile.id,tile]));
        renderTiles();
      }).catch(()=>{}).finally(()=>{ fetching = null; });
    }
  }};
}
