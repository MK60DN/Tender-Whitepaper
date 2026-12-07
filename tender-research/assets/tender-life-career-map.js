(() => {
  let state = null;
  const WORLDS = [
    { id:'ai', name:'人工智能与数据', short:'AI 数据', color:'#ea4314', roles:['数据分析','AI 产品','模型评测'], skills:['数据清洗','统计思维','提示与评测'], quests:['清洗一份真实销售数据','写三条可验证发现','完成一页模型评测报告'], motivation:{stability:2,income:4,creativity:5,freedom:4,impact:4}, evidence:'数据分析报告 + 评测记录' },
    { id:'tech', name:'科技创新', short:'科技创新', color:'#d75b2b', roles:['研发','产品','硬件与创业'], skills:['需求验证','原型制作','用户测试'], quests:['访谈 3 个用户','做一个可点击原型','组织一次测试复盘'], motivation:{stability:2,income:4,creativity:5,freedom:5,impact:4}, evidence:'原型 + 用户测试结果' },
    { id:'manufacturing', name:'先进制造', short:'先进制造', color:'#b26b1f', roles:['工艺','质量','供应链工程'], skills:['流程分析','质量追踪','现场改善'], quests:['画出现场流程','找出一个质量断点','提出一项改善方案'], motivation:{stability:5,income:4,creativity:3,freedom:2,impact:3}, evidence:'流程改善方案 + 结果记录' },
    { id:'health', name:'医疗健康', short:'医疗健康', color:'#1f6f55', roles:['健康服务','医疗产品','心理支持'], skills:['服务流程','风险识别','沟通与边界'], quests:['访谈一名服务对象','做一次流程演练','写一份风险升级方案'], motivation:{stability:5,income:3,creativity:3,freedom:2,impact:5}, evidence:'服务流程 + 风险预案' },
    { id:'green', name:'绿色能源', short:'绿色能源', color:'#4b7f52', roles:['新能源','碳管理','环境项目'], skills:['能耗分析','项目测算','公共沟通'], quests:['测算一次能耗','比较两种方案','写一份社区行动建议'], motivation:{stability:4,income:3,creativity:4,freedom:3,impact:5}, evidence:'测算表 + 行动建议' },
    { id:'creative', name:'创意内容', short:'创意内容', color:'#9b4d74', roles:['内容策划','视觉','视频与叙事'], skills:['选题','创作','发布反馈'], quests:['做一个选题','完成一件作品','收集 10 条反馈并复盘'], motivation:{stability:1,income:2,creativity:5,freedom:5,impact:4}, evidence:'作品集 + 反馈复盘' },
    { id:'education', name:'教育与学习', short:'教育学习', color:'#5b6f9b', roles:['教学','课程设计','学习支持'], skills:['任务设计','解释能力','学习评估'], quests:['设计一节 20 分钟课','带一个学习者完成任务','记录学习结果'], motivation:{stability:4,income:3,creativity:4,freedom:3,impact:5}, evidence:'课程作品 + 学习结果' },
    { id:'business', name:'金融商业', short:'金融商业', color:'#c58a1e', roles:['商业分析','运营','咨询'], skills:['商业分析','客户研究','风险判断'], quests:['分析一个真实业务','访谈一名客户','做一份决策备忘录'], motivation:{stability:4,income:5,creativity:3,freedom:3,impact:3}, evidence:'商业分析 + 决策备忘录' },
    { id:'public', name:'公共服务', short:'公共服务', color:'#587a8a', roles:['政策','社区','公共项目'], skills:['需求调研','服务设计','公共沟通'], quests:['访谈三类人群','画一张服务地图','提出一项改进方案'], motivation:{stability:5,income:2,creativity:3,freedom:2,impact:5}, evidence:'服务地图 + 公共建议' },
    { id:'logistics', name:'供应链物流', short:'供应链', color:'#7c6b41', roles:['供应链','仓储','跨境采购'], skills:['路径优化','异常处理','成本测算'], quests:['画一条供应链','找出一个异常点','做一次成本对比'], motivation:{stability:5,income:4,creativity:3,freedom:2,impact:3}, evidence:'供应链方案 + 成本结果' },
    { id:'consumer', name:'消费服务', short:'消费服务', color:'#a35f4c', roles:['零售','品牌','客户体验'], skills:['用户研究','服务改进','行动执行'], quests:['观察一次服务','访谈一名客户','设计一个改进行动'], motivation:{stability:3,income:4,creativity:4,freedom:3,impact:3}, evidence:'服务改进方案 + 反馈' },
    { id:'venture', name:'创业与社会创新', short:'创业创新', color:'#6b5b95', roles:['创始人','项目负责人','公益创新'], skills:['问题定义','资源组织','最小验证'], quests:['写一个问题陈述','做一个最小验证','找 5 个潜在用户反馈'], motivation:{stability:1,income:3,creativity:5,freedom:5,impact:5}, evidence:'验证记录 + 下一步决定' }
  ];
  const MOTIVATIONS = { stability:'稳定', income:'收入', creativity:'创造', freedom:'自由', impact:'影响力' };
  let currentMotivation = '';
  let currentWorld = WORLDS[0];
  let nodes = [];
  const esc = (value) => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const renderDetail = (world) => {
    const detail = state.root.querySelector('#career-world-detail');
    if (!detail) return;
    const score = currentMotivation ? `<span class="career-score">${MOTIVATIONS[currentMotivation]}匹配 ${world.motivation[currentMotivation]}/5</span>` : '<span class="career-score">选择一个优先级可查看匹配度</span>';
    detail.innerHTML = `<div class="career-detail-head"><span class="career-detail-kicker">CAREER WORLD</span><h3>${esc(world.name)}</h3>${score}</div><p class="career-detail-lead">进入这个世界，不是选择一辈子，而是先完成一组真实任务，看看自己是否愿意继续。</p><div class="career-detail-grid"><div><h4>代表角色</h4><ul>${world.roles.map((x)=>`<li>${esc(x)}</li>`).join('')}</ul></div><div><h4>需要能力</h4><ul>${world.skills.map((x)=>`<li>${esc(x)}</li>`).join('')}</ul></div></div><h4>第一组任务</h4><ol>${world.quests.map((x)=>`<li>${esc(x)}</li>`).join('')}</ol><div class="career-evidence"><span>通关证据</span><strong>${esc(world.evidence)}</strong></div>`;
  };
  const selectWorld = (world, button) => {
    currentWorld = world;
    nodes.forEach((node) => node.classList.toggle('active', node === button));
    renderDetail(world);
  };
  const renderMotivation = () => {
    state.root.querySelectorAll('[data-motivation]').forEach((button) => {
      const key = button.dataset.motivation;
      const active = key === currentMotivation;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    nodes.forEach((node) => {
      const score = node._world.motivation[currentMotivation] || 0;
      node.dataset.score = String(score);
      node.classList.toggle('match', Boolean(currentMotivation) && score >= 4);
      node.style.opacity = currentMotivation && score <= 2 ? '.48' : '1';
    });
    if (currentWorld) renderDetail(currentWorld);
  };
  const renderWorlds = () => {
    const orbit = state.root.querySelector('#career-orbit');
    const svg = state.root.querySelector('#career-orbit-lines');
    if (!orbit || !svg) return;
    orbit.querySelectorAll('.career-node').forEach((node) => node.remove());
    svg.innerHTML = '';
    nodes = [];
    WORLDS.forEach((world, index) => {
      const angle = (-Math.PI / 2) + (index * Math.PI * 2 / WORLDS.length);
      const x = 50 + 41 * Math.cos(angle);
      const y = 50 + 41 * Math.sin(angle);
      const line = document.createElementNS('http://www.w3.org/2000/svg','line');
      line.setAttribute('x1','50'); line.setAttribute('y1','50'); line.setAttribute('x2',String(x)); line.setAttribute('y2',String(y));
      line.setAttribute('stroke',world.color); line.setAttribute('stroke-width','0.22'); line.setAttribute('stroke-opacity','0.35');
      svg.appendChild(line);
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'career-node'; button.style.left = `${x}%`; button.style.top = `${y}%`; button.style.setProperty('--world-color', world.color);
      button.innerHTML = `<span>${esc(world.short)}</span>`; button._world = world;
      button.addEventListener('click', () => selectWorld(world, button));
      orbit.appendChild(button); nodes.push(button);
    });
    selectWorld(currentWorld, nodes[0]);
  };
  const init = (root) => {
    if (!root) return;
    destroy();
    state = { root };
    root.querySelectorAll('[data-motivation]').forEach((button) => {
      button.addEventListener('click', () => {
        const next = button.dataset.motivation;
        currentMotivation = currentMotivation === next ? '' : next;
        renderMotivation();
      });
    });
    renderWorlds();
  };
  const destroy = () => { state = null; };
  window.TenderLifeCareerMap = { init, destroy };
})();
