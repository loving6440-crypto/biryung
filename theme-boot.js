'use strict';
try { if (localStorage.getItem('biryeong-theme') === 'light') document.documentElement.dataset.theme = 'light'; } catch (_) {}
// V.01-72 점검 중: 지난번에 점검 중이었으면 게임이 번쩍 보이지 않게 먼저 가린다(관리자 제외). 끝났는지는 maintenance.js 가 곧 다시 묻는다.
try { if (localStorage.getItem('biryeong-maintenance') === '1' && !/[?&]admin\b/.test(location.search) && !JSON.parse(localStorage.getItem('biryeong-accounts-v1') || '{}')?.users?.[localStorage.getItem('biryeong-session-v1')]?.admin) document.documentElement.classList.add('is-maint'); } catch (_) {}
