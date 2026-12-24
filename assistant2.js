/* 第二个智能体「行业研究助手」的聊天气泡。
 *
 * 平台自带的 embedLite.js 气泡在同一页面只支持一个实例（内部用 document.querySelector
 * 取第一个气泡元素），两个 WebLiteClient 会互相覆盖。因此这一个气泡由本文件自己实现：
 * 样式与平台气泡一致，放在「华科校园手册问答助手」气泡的上方；点开后用 iframe 打开
 * 「行业研究助手」的 Web 服务对话页。
 */
(function () {
  if (document.getElementById('assistant2-root')) return;

  var APP_NAME = '行业研究助手';
  var APP_KEY = 'dcmfga1b9rs4hctjdllg';
  var CHAT_URL = 'https://agent.hust.edu.cn/product/llm/chat/dcmfga1b9rsdh6gfh2gg';
  var CONFIG_URL = 'https://agent.hust.edu.cn/api/proxy/websdk/get_websdk_config';

  var css = [
    '.assistant2-bubble{position:fixed;bottom:160px;right:10px;width:48px;height:48px;border-radius:50%;cursor:pointer;z-index:1000;box-shadow:0 2px 8px rgba(0,0,0,.1);border:1px solid #eaedf1;display:flex;justify-content:center;align-items:center;background:#fff;padding:0;margin:0}',
    '.assistant2-bubble img{width:40px;height:40px;border-radius:50%;display:block;object-fit:cover}',
    '.assistant2-bubble .assistant2-fallback{font-size:11px;line-height:1.15;color:#333;text-align:center;padding:0 4px}',
    '.assistant2-tip{position:absolute;right:100%;top:50%;transform:translateY(-50%);display:flex;align-items:center;padding-right:8px;opacity:0;pointer-events:none;transition:opacity .2s ease}',
    '.assistant2-bubble:hover .assistant2-tip{opacity:1;pointer-events:auto}',
    '.assistant2-tip-text{max-width:140px;background:#333;color:#fff;padding:8px 12px;border-radius:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12px;line-height:20px}',
    '.assistant2-tip-arrow{display:inline-block;width:0;height:0;border-top:6px solid transparent;border-bottom:6px solid transparent;border-left:6px solid #333}',
    '.assistant2-panel{width:420px;max-width:calc(100vw - 80px);height:calc(100vh - 24px);position:fixed;right:70px;bottom:12px;border-radius:12px;opacity:0;pointer-events:none;transition:opacity .2s ease;background:#fff;box-shadow:0 5px 15px 0 rgba(0,0,0,.03),0 15px 35px -2px rgba(0,0,0,.05);z-index:1001;overflow:hidden}',
    '.assistant2-panel.is-open{opacity:1;pointer-events:auto}',
    '.assistant2-frame{border:none;width:100%;height:100%;border-radius:12px;display:block}'
  ].join('\n');
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  var root = document.createElement('div');
  root.id = 'assistant2-root';

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'assistant2-bubble';
  btn.setAttribute('aria-label', '打开' + APP_NAME + '对话');

  var img = document.createElement('img');
  img.alt = '';
  img.style.display = 'none';

  var fallback = document.createElement('span');
  fallback.className = 'assistant2-fallback';
  fallback.textContent = APP_NAME;

  var tip = document.createElement('span');
  tip.className = 'assistant2-tip';
  var tipText = document.createElement('span');
  tipText.className = 'assistant2-tip-text';
  tipText.textContent = APP_NAME;
  var tipArrow = document.createElement('span');
  tipArrow.className = 'assistant2-tip-arrow';
  tip.appendChild(tipText);
  tip.appendChild(tipArrow);

  btn.appendChild(img);
  btn.appendChild(fallback);
  btn.appendChild(tip);

  var panel = document.createElement('div');
  panel.className = 'assistant2-panel';
  var frame = document.createElement('iframe');
  frame.className = 'assistant2-frame';
  frame.allow = 'microphone; autoplay; fullscreen';
  frame.title = APP_NAME;
  panel.appendChild(frame);

  root.appendChild(btn);
  root.appendChild(panel);
  document.body.appendChild(root);

  var opened = false;
  function closePanel() {
    panel.classList.remove('is-open');
    opened = false;
  }
  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    if (opened) {
      closePanel();
      return;
    }
    if (!frame.src) frame.src = CHAT_URL;
    panel.classList.add('is-open');
    opened = true;
  });
  document.addEventListener('click', function (e) {
    if (opened && !root.contains(e.target)) closePanel();
  });

  // 取平台的名称和头像（与官方气泡一致）；取不到就用默认文字
  try {
    fetch(CONFIG_URL, {
      method: 'POST',
      mode: 'cors',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ AppKey: APP_KEY })
    }).then(function (r) { return r.json(); }).then(function (t) {
      if (t && t.AppName) tipText.textContent = t.AppName;
      if (t && t.AppImageUrl) {
        img.onload = function () { fallback.style.display = 'none'; img.style.display = 'block'; };
        img.src = t.AppImageUrl;
      }
    }).catch(function () {});
  } catch (err) {}
})();
