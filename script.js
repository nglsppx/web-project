document.addEventListener('DOMContentLoaded', () => {

    // --- 1. 页面导航 ---
    const pages = document.querySelectorAll('.page-container');
    const gotoCreatorBtn = document.getElementById('goto-creator-btn');
    const gotoStoriesBtn = document.getElementById('goto-stories-btn');
    const gotoStoriesBtnForPlay = document.getElementById('goto-stories-btn-for-play');
    const backToHomeBtns = document.querySelectorAll('.back-to-home-btn');

    function showPage(pageId) {
        pages.forEach(page => {
            page.classList.toggle('page-hidden', page.id !== pageId);
        });
    }

    gotoCreatorBtn.addEventListener('click', () => createNewStory());
    gotoStoriesBtn.addEventListener('click', () => { renderStoryListPage(); showPage('stories-page'); });
    gotoStoriesBtnForPlay.addEventListener('click', () => { renderStoryListPage(); showPage('stories-page'); });
    backToHomeBtns.forEach(btn => btn.addEventListener('click', () => showPage('home-page')));

    // --- 2. 核心状态管理 ---
    let storyCards = [];
    let currentLoadedCardId = null;
    let worldBookData = [];
    let currentlyEditingWorldBookId = null;
    let currentPlayStory = null;

    // --- 3. DOM元素获取 ---
    const worldbookList = document.getElementById('worldbook-list');
    const addWorldbookBtn = document.getElementById('add-worldbook-btn');
    const worldbookEditor = document.getElementById('worldbook-editor');
    const worldbookEditorTitle = document.getElementById('worldbook-editor-title');
    const worldbookEditorContent = document.getElementById('worldbook-editor-content');
    const saveWorldbookBtn = document.getElementById('save-worldbook-btn');
    const cancelWorldbookBtn = document.getElementById('cancel-worldbook-btn');
    const playStoryTitle = document.getElementById('play-story-title');
    const playChatHistory = document.getElementById('play-chat-history');
    const playUserInput = document.getElementById('play-user-input');
    const playSendBtn = document.getElementById('play-send-btn');

    // --- 4. 世界书模块 ---
    function renderWorldBookList() {
        worldbookList.innerHTML = '';
        if (worldBookData.length === 0) {
            worldbookList.innerHTML = '<p style="text-align:center; color:#aaa;">还没有任何设定...</p>';
            return;
        }
        worldBookData.forEach(item => {
            const details = document.createElement('details');
            details.className = 'worldbook-item-details';
            if (item.id === currentlyEditingWorldBookId) details.open = true;
            details.innerHTML = `
                <summary class="worldbook-item-summary">
                    <span class="worldbook-title">${item.title}</span>
                    <div class="worldbook-actions">
                        <button class="edit-btn" data-id="${item.id}">✏️</button>
                        <button class="delete-btn" data-id="${item.id}">🗑️</button>
                    </div>
                </summary>
                <div class="worldbook-item-content"><pre>${item.content || '（无详细内容）'}</pre></div>`;
            worldbookList.appendChild(details);
        });
        addEventListenersToWorldBookButtons();
    }

    function addEventListenersToWorldBookButtons() {
        document.querySelectorAll('#worldbook-panel .edit-btn').forEach(btn => btn.addEventListener('click', e => { e.stopPropagation(); handleEditItem(e.target.closest('button').dataset.id); }));
        document.querySelectorAll('#worldbook-panel .delete-btn').forEach(btn => btn.addEventListener('click', e => { e.stopPropagation(); handleDeleteItem(e.target.closest('button').dataset.id); }));
    }

    addWorldbookBtn.addEventListener('click', () => { currentlyEditingWorldBookId = null; worldbookEditorTitle.value = ''; worldbookEditorContent.value = ''; worldbookEditor.classList.remove('hidden'); worldbookEditorTitle.focus(); });
    cancelWorldbookBtn.addEventListener('click', () => { worldbookEditor.classList.add('hidden'); currentlyEditingWorldBookId = null; });

    saveWorldbookBtn.addEventListener('click', () => {
        const title = worldbookEditorTitle.value.trim();
        const content = worldbookEditorContent.value.trim();
        if (!title) return alert('条目标题不能为空！');
        if (currentlyEditingWorldBookId) {
            const item = worldBookData.find(i => i.id === currentlyEditingWorldBookId);
            item.title = title; item.content = content;
        } else {
            worldBookData.push({ id: 'wb-' + Date.now(), title, content, isActive: true });
        }
        renderWorldBookList();
        worldbookEditor.classList.add('hidden');
        currentlyEditingWorldBookId = null;
    });

    function handleEditItem(id) {
        const item = worldBookData.find(i => i.id === id);
        if (!item) return;
        currentlyEditingWorldBookId = id;
        worldbookEditorTitle.value = item.title;
        worldbookEditorContent.value = item.content;
        worldbookEditor.classList.remove('hidden');
        renderWorldBookList();
    }

    function handleDeleteItem(id) {
        if (confirm('确定要删除这个设定条目吗？')) {
            worldBookData = worldBookData.filter(item => item.id !== id);
            renderWorldBookList();
        }
    }

    // --- 5. 故事卡与游玩模式管理 ---
    function createNewStory() {
        currentLoadedCardId = null; worldBookData = []; currentlyEditingWorldBookId = null;
        document.getElementById('story-card-name').value = '';
        document.getElementById('pre-prompt').value = '';
        document.getElementById('post-prompt').value = '';
        document.getElementById('chat-history').innerHTML = `<div class="message bot-message">一个新的故事开始了...</div>`;
        renderWorldBookList();
        showPage('creator-page');
    }


// 找到旧的 packageCurrentState 函数，并用下面这个版本完全替换它
function packageCurrentState() {
    // 不再从 DOM 读取，直接使用 currentLoadedCardId 对应的故事卡中的 chatHistory 数组
    // 如果没有加载故事卡，就创建一个空的默认结构
    const currentCard = storyCards.find(card => card.id === currentLoadedCardId);
    const chatHistoryToSave = currentCard ? currentCard.chatHistory : [];

    return {
        name: document.getElementById('story-card-name').value || `未命名故事 ${new Date().toLocaleDateString()}`,
        prePrompt: document.getElementById('pre-prompt').value,
        postPrompt: document.getElementById('post-prompt').value,
        worldBook: worldBookData,
        chatHistory: chatHistoryToSave // 直接保存这个数组
    };
}

    function saveStoryCard() {
        const state = packageCurrentState();
        if (currentLoadedCardId) {
            const index = storyCards.findIndex(card => card.id === currentLoadedCardId);
            if (index !== -1) storyCards[index] = { ...storyCards[index], ...state, lastModified: Date.now() };
        } else {
            const newCard = { id: 'sc-' + Date.now(), ...state, lastModified: Date.now() };
            storyCards.push(newCard);
            currentLoadedCardId = newCard.id;
        }
        localStorage.setItem('storyCards', JSON.stringify(storyCards));
        alert('故事已保存!');
        renderStoryListPage();
    }

    // ==========================================================
    // --- 关键改动开始 ---
    // ==========================================================
    
    /**
     * 新增函数：保存当前游玩模式的对话进度
     */
    function saveCurrentPlaySession() {
        if (!currentPlayStory) return;
        const index = storyCards.findIndex(card => card.id === currentPlayStory.id);
        if (index !== -1) {
            storyCards[index].chatHistory = currentPlayStory.chatHistory;
            storyCards[index].lastModified = Date.now();
            localStorage.setItem('storyCards', JSON.stringify(storyCards));
        }
    }
    
    // ==========================================================
    // --- 关键改动结束 ---
    // ==========================================================

    function renderStoryListPage() {
        const container = document.getElementById('story-list-container');
        container.innerHTML = '';
        if (storyCards.length === 0) { container.innerHTML = '<p>还没有任何故事，快去创作一个吧！</p>'; return; }
        [...storyCards].sort((a, b) => b.lastModified - a.lastModified).forEach(card => {
            const el = document.createElement('div');
            el.className = 'story-list-item';
            el.innerHTML = `
                <div class="story-info"><span class="story-name">${card.name}</span><span class="story-date">最后修改: ${new Date(card.lastModified).toLocaleString()}</span></div>
                <div class="story-actions"><button class="play-btn" data-id="${card.id}">▶︎ 游玩</button><button class="load-btn" data-id="${card.id}">⚙️ 编辑</button><button class="delete-btn" data-id="${card.id}">🗑️ 删除</button></div>`;
            container.appendChild(el);
        });
    }

   // script.js

// 找到旧的 loadStoryCard 函数，并用下面这个版本完全替换它
function loadStoryCard(id) {
    const card = storyCards.find(c => c.id === id);
    if (!card) return;
    currentLoadedCardId = id;
    worldBookData = card.worldBook || [];
    document.getElementById('story-card-name').value = card.name;
    document.getElementById('pre-prompt').value = card.prePrompt;
    document.getElementById('post-prompt').value = card.postPrompt;
    renderWorldBookList();
    const historyContainer = document.getElementById('chat-history');
    historyContainer.innerHTML = '';
    // 确保这里使用 card.chatHistory 里的原始 content
    if (card.chatHistory) {
        card.chatHistory.forEach(msg => appendMessage(msg.content, msg.role === 'bot' ? 'bot-message' : 'user-message', 'chat-history'));
    } else {
        // 如果没有历史消息，初始化一个默认的
        appendMessage('一个新的故事开始了...', 'bot-message', 'chat-history');
    }
    showPage('creator-page');
}


// script.js

// 找到旧的 appendMessage 函数，并用下面这个版本完全替换它
function appendMessage(message, className, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return; 

    const el = document.createElement('div');
    el.className = `message ${className}`;

    // 关键：确保无论是何种来源的message，
    // 都通过 marked.parse() 转换为HTML，然后用 .innerHTML 渲染。
    // .textContent 会把所有标记当作纯文本，是导致问题的原因。
    el.innerHTML = marked.parse(message);

    container.appendChild(el);
    container.scrollTop = container.scrollHeight;
    return el;
}

    function deleteStoryCard(id) {
        if (confirm('确定要永久删除这个故事吗？此操作无法撤销。')) {
            storyCards = storyCards.filter(card => card.id !== id);
            localStorage.setItem('storyCards', JSON.stringify(storyCards));
            renderStoryListPage();
        }
    }



// 找到旧的 loadStoryForPlay 函数，并用下面这个版本完全替换它
function loadStoryForPlay(id) {
    const card = storyCards.find(c => c.id === id);
    if (!card) return;
    currentPlayStory = JSON.parse(JSON.stringify(card)); // 保持深拷贝
    playStoryTitle.textContent = card.name;
    playChatHistory.innerHTML = '';
    // 确保这里使用 currentPlayStory.chatHistory 里的原始 content
    if (currentPlayStory.chatHistory && currentPlayStory.chatHistory.length > 0) {
        currentPlayStory.chatHistory.forEach(msg => appendMessage(msg.content, msg.role === 'bot' ? 'bot-message' : 'user-message', 'play-chat-history'));
    } else {
        appendMessage('故事开始了...', 'bot-message', 'play-chat-history');
    }
    showPage('play-page');
}

    // --- API 调用相关 ---
    async function callGeminiAPI(fullPrompt, containerId) {
        const thinkingMessage = appendMessage('AI正在思考中...', 'bot-message', containerId);
        try {
            const response = await fetch('/api/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ fullPrompt }),
            });
            const data = await response.json();
            thinkingMessage.remove();
            if (!response.ok) {
                appendMessage(`出错了: ${data.message || '未知错误'}`, 'bot-message', containerId);
                return;
            }
            
            const aiReply = data.reply;
            appendMessage(aiReply, 'bot-message', containerId);
            
            // ==========================================================
            // --- 关键改动 ---
            // ==========================================================
            if (containerId === 'play-chat-history' && currentPlayStory && currentPlayStory.chatHistory) {
                currentPlayStory.chatHistory.push({ role: 'bot', content: aiReply });
                saveCurrentPlaySession(); // 每次AI回复后自动存档
            }
            // ==========================================================

        } catch (error) {
            thinkingMessage.remove();
            appendMessage(`请求失败，请检查网络或服务器状态。`, 'bot-message', containerId);
        }
    }

    // 创作页的“生成”按钮事件
    document.getElementById('send-btn').addEventListener('click', () => {
        const userInput = document.getElementById('user-input');
        const userText = userInput.value.trim();
        if (!userText) return;
        appendMessage(userText, 'user-message', 'chat-history');
        userInput.value = '';
        const state = packageCurrentState();
        const worldBookText = state.worldBook.filter(i => i.isActive !== false).map(item => `${item.title}: ${item.content}`).join('\n');
        const fullPrompt = `${state.prePrompt}\n\n[世界书设定]:\n${worldBookText}\n\n[用户输入]:\n${userText}\n\n${state.postPrompt}`;
        callGeminiAPI(fullPrompt, 'chat-history');
    });

    // 游玩页的“发送”按钮事件
    playSendBtn.addEventListener('click', () => {
        const userText = playUserInput.value.trim();
        if (!userText) return;
        appendMessage(userText, 'user-message', 'play-chat-history');
        playUserInput.value = '';
        
        // ==========================================================
        // --- 关键改动 ---
        // ==========================================================
        if (currentPlayStory && currentPlayStory.chatHistory) {
            currentPlayStory.chatHistory.push({ role: 'user', content: userText });
        }
        // ==========================================================

        if (!currentPlayStory) {
            appendMessage('错误：没有加载任何故事。', 'bot-message', 'play-chat-history');
            return;
        }
        const worldBookText = currentPlayStory.worldBook.filter(i => i.isActive !== false).map(item => `${item.title}: ${item.content}`).join('\n');
        
        // 升级：将过去的对话历史也加入到上下文中，让AI拥有记忆
        const historyText = currentPlayStory.chatHistory
            .map(msg => `${msg.role === 'bot' ? 'AI' : 'User'}: ${msg.content}`)
            .join('\n');

        const fullPrompt = `${currentPlayStory.prePrompt}\n\n[世界书设定]:\n${worldBookText}\n\n[过去的对话历史]:\n${historyText}\n\n[用户最新输入]:\n(此句不需要了，因为已经包含在historyText中)\n\n${currentPlayStory.postPrompt}`;
        
        callGeminiAPI(fullPrompt, 'play-chat-history');
    });
    
    // --- 6. 事件监听 ---
    document.getElementById('save-story-btn').addEventListener('click', saveStoryCard);
    document.getElementById('story-list-container').addEventListener('click', (e) => {
        const target = e.target.closest('button');
        if (!target) return;
        const id = target.dataset.id;
        if (target.classList.contains('play-btn')) loadStoryForPlay(id);
        if (target.classList.contains('load-btn')) loadStoryCard(id);
        if (target.classList.contains('delete-btn')) deleteStoryCard(id);
    });

    // --- 7. 应用启动 ---
    function initialize() {
        const saved = localStorage.getItem('storyCards');
        storyCards = saved ? JSON.parse(saved) : [];
        renderStoryListPage();
        showPage('home-page');
    }
    initialize();
});