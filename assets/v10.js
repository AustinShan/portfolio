/* v10 · AI 分类页排序：无堂商业案例在前，其余精选在后（幂等，可重复加载） */
(function () {
  var W = window.WORKS;
  if (!W || !W.modes || !W.modes['ai-video']) return;
  var order = [
    'wutang-loulan', 'wutang-rail', 'wutang-fuxing', 'wutang-banlangen',
    'wutang-bencao', 'wutang-shumo', 'wutang-tiger', 'wutang-science',
    'wutang-meijun', 'giggle', 'zhaxi', 'zuoting'
  ];
  var m = W.modes['ai-video'];
  if (!m.works || m.works.length !== order.length) return;
  var map = {};
  for (var i = 0; i < m.works.length; i++) map[m.works[i].id] = m.works[i];
  for (var j = 0; j < order.length; j++) if (!map[order[j]]) return;
  m.works = order.map(function (id) { return map[id]; });
  m.works.forEach(function (w, i) { w.no = ('000' + (i + 1)).slice(-3); });
})();