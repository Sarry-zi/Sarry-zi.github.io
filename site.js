/* ==========================================================================
   个人成长网页 · 交互脚本
   --------------------------------------------------------------------------
   全部逻辑在前端完成，不请求任何服务器，因此直接双击 HTML 文件也能用。
   1) 学习记录：按状态筛选 + 关键词搜索 + 结果计数与空状态
   2) 技能页：可运行的 softmax 权重计算演示
   3) 联系页：表单校验、本地提交反馈、复制邮箱
   每段都先判断页面上有没有对应元素，缺了就直接跳过，不影响其他功能。
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- 1. 学习记录筛选与搜索 ---------- */
  function initRecords() {
    var list = document.getElementById('record-list');
    if (!list) return;

    var items = Array.prototype.slice.call(list.querySelectorAll('.record'));
    var chips = Array.prototype.slice.call(document.querySelectorAll('.chip'));
    var search = document.getElementById('record-search');
    var resultLine = document.getElementById('record-result');
    var empty = document.getElementById('record-empty');
    var total = items.length;
    var current = 'all';

    function matchesFilter(item) {
      if (current === 'all') return true;
      if (current === 'solved') return item.getAttribute('data-status') === 'solved';
      if (current === 'open') return item.getAttribute('data-status') === 'open';
      return (item.getAttribute('data-topics') || '').indexOf(current) !== -1;
    }

    function matchesQuery(item, query) {
      if (!query) return true;
      var text = (item.textContent || '').toLowerCase();
      return text.indexOf(query) !== -1;
    }

    function apply() {
      var query = search ? search.value.trim().toLowerCase() : '';
      var shown = 0;

      items.forEach(function (item) {
        var visible = matchesFilter(item) && matchesQuery(item, query);
        item.hidden = !visible;
        if (visible) shown += 1;
      });

      if (resultLine) {
        resultLine.textContent = shown === total
          ? '共 ' + total + ' 条记录'
          : '显示 ' + shown + ' / 共 ' + total + ' 条记录';
      }
      if (empty) empty.hidden = shown !== 0;
    }

    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        current = chip.getAttribute('data-filter') || 'all';
        chips.forEach(function (other) {
          other.setAttribute('aria-pressed', other === chip ? 'true' : 'false');
        });
        apply();
      });
    });

    if (search) {
      search.addEventListener('input', apply);
      // 回车不提交任何东西，避免误触发表单行为
      search.addEventListener('keydown', function (event) {
        if (event.key === 'Enter') event.preventDefault();
      });
    }

    apply();
  }

  /* ---------- 2. softmax 权重计算演示 ---------- */
  function initSoftmax() {
    var form = document.getElementById('softmax-form');
    if (!form) return;

    var input = document.getElementById('softmax-input');
    var status = document.getElementById('softmax-status');
    var bars = document.getElementById('softmax-bars');

    function parse(raw) {
      return raw
        .split(/[,，\s]+/)
        .filter(function (token) { return token.length > 0; })
        .map(function (token) { return Number(token); });
    }

    function render(values) {
      var max = Math.max.apply(null, values);
      var exps = values.map(function (v) { return Math.exp(v - max); });
      var sum = exps.reduce(function (a, b) { return a + b; }, 0);
      var weights = exps.map(function (e) { return e / sum; });

      while (bars.firstChild) bars.removeChild(bars.firstChild);

      weights.forEach(function (w, i) {
        var li = document.createElement('li');
        var row = document.createElement('div');
        row.className = 'bars__row';

        var name = document.createElement('span');
        name.textContent = 'x' + (i + 1);

        var track = document.createElement('span');
        track.className = 'bars__track';
        var fill = document.createElement('span');
        fill.className = 'bars__fill';
        fill.style.width = (w * 100).toFixed(1) + '%';
        track.appendChild(fill);

        var value = document.createElement('span');
        value.textContent = (w * 100).toFixed(1) + '%';

        row.appendChild(name);
        row.appendChild(track);
        row.appendChild(value);
        li.appendChild(row);
        bars.appendChild(li);
      });

      // 累加结果放在文字里，方便核对是否归一
      status.textContent =
        '输入 ' + values.length + ' 个值，先减去最大值 ' + max.toFixed(2) +
        ' 再取指数，权重之和为 ' +
        weights.reduce(function (a, b) { return a + b; }, 0).toFixed(4) + '。';
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var values = parse(input.value);

      if (values.length < 2) {
        status.textContent = '至少输入两个数字，用逗号或空格分隔，例如：2, 1, 0.5';
        return;
      }
      if (values.some(function (v) { return !isFinite(v); })) {
        status.textContent = '有输入不是数字，检查一下有没有多余的符号。';
        return;
      }

      render(values);
    });

    // 页面打开时先跑一次默认值，让证据是可见的
    var initial = parse(input.value);
    if (initial.length >= 2 && initial.every(function (v) { return isFinite(v); })) {
      render(initial);
    }
  }

  /* ---------- 3. 联系页：表单校验与本地反馈 ---------- */
  function initContact() {
    var form = document.getElementById('contact-form');
    if (!form) return;

    var notice = document.getElementById('form-notice');
    var fields = [
      { el: document.getElementById('f-name'), msg: '请填写怎么称呼你。' },
      { el: document.getElementById('f-email'), msg: '请填写邮箱，方便回复。', kind: 'email' },
      { el: document.getElementById('f-message'), msg: '留言至少 10 个字，说明来意会更好回复。', min: 10 }
    ];

    function setError(field, text) {
      var box = document.getElementById(field.el.id + '-error');
      if (box) box.textContent = text || '';
      if (text) {
        field.el.setAttribute('aria-invalid', 'true');
      } else {
        field.el.removeAttribute('aria-invalid');
      }
    }

    function validate(field) {
      var value = (field.el.value || '').trim();
      if (!value) return field.msg;
      if (field.kind === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        return '邮箱格式不太对，检查一下 @ 前后的内容。';
      }
      if (field.min && value.length < field.min) return field.msg;
      return '';
    }

    fields.forEach(function (field) {
      if (!field.el) return;
      field.el.addEventListener('blur', function () {
        setError(field, validate(field));
      });
      field.el.addEventListener('input', function () {
        if (field.el.getAttribute('aria-invalid') === 'true') {
          setError(field, validate(field));
        }
      });
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var firstInvalid = null;

      fields.forEach(function (field) {
        if (!field.el) return;
        var text = validate(field);
        setError(field, text);
        if (text && !firstInvalid) firstInvalid = field.el;
      });

      if (firstInvalid) {
        notice.textContent = '';
        firstInvalid.focus();
        return;
      }

      var name = document.getElementById('f-name').value.trim();
      var mail = document.getElementById('f-email').value.trim();
      var topic = document.getElementById('f-topic');
      var message = document.getElementById('f-message').value.trim();
      var topicText = topic && topic.selectedIndex > 0 ? topic.options[topic.selectedIndex].text : '未选择';

      // 这个页面没有后端：把内容整理成一段回执，并给一个邮件草稿入口
      var subject = '来自个人主页的留言：' + topicText;
      var mailto = 'mailto:3324608568@qq.com?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(message + '\n\n署名：' + name + '\n回复邮箱：' + mail);

      notice.innerHTML = '';
      var title = document.createElement('strong');
      title.textContent = '已在这台设备上生成回执，没有发送到任何服务器。';
      var summary = document.createElement('ul');
      [
        '称呼：' + name,
        '邮箱：' + mail,
        '来意：' + topicText,
        '留言：' + message.length + ' 个字'
      ].forEach(function (line) {
        var li = document.createElement('li');
        li.textContent = line;
        summary.appendChild(li);
      });
      var tip = document.createElement('p');
      tip.style.marginTop = '0.6rem';
      var link = document.createElement('a');
      link.href = mailto;
      link.textContent = '用邮件客户端发出这封留言';
      tip.appendChild(link);
      tip.appendChild(document.createTextNode('（会打开邮件客户端，把留言作为草稿发到 3324608568@qq.com）'));

      notice.appendChild(title);
      notice.appendChild(summary);
      notice.appendChild(tip);
      notice.focus();
    });

    // 复制邮箱
    var copyBtn = document.getElementById('copy-email');
    var copyStatus = document.getElementById('copy-status');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var email = copyBtn.getAttribute('data-email') || '';
        function done(text) {
          if (copyStatus) copyStatus.textContent = text;
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(email).then(function () {
            done('已复制：' + email);
          }, function () {
            done('复制失败，请手动选中邮箱地址。');
          });
        } else {
          var temp = document.createElement('textarea');
          temp.value = email;
          document.body.appendChild(temp);
          temp.select();
          try {
            document.execCommand('copy');
            done('已复制：' + email);
          } catch (err) {
            done('复制失败，请手动选中邮箱地址。');
          }
          document.body.removeChild(temp);
        }
      });
    }
  }

  /* ---------- 4. 顺带把页脚年份写成当前年 ---------- */
  function initYear() {
    var year = document.getElementById('footer-year');
    if (year) year.textContent = String(new Date().getFullYear());
  }

  document.addEventListener('DOMContentLoaded', function () {
    initRecords();
    initSoftmax();
    initContact();
    initYear();
  });
})();
