
        function openAIWidget() {
            if (typeof BerkeAI !== 'undefined' && (BerkeAI.activeMode || 'ai') === 'ai' && typeof openBerkeAIWindow === 'function') { openBerkeAIWindow(); return; }
            const widget = document.getElementById('ai-widget');
            if (widget && !widget.classList.contains('active')) toggleAI();
            setupAITTSObserver();
        }

        function setupAITTSObserver() {
            const chatBody = document.getElementById('ai-chat-body');
            if (!chatBody || chatBody._ttsObserverAttached) return;
            chatBody._ttsObserverAttached = true;
            const observer = new MutationObserver(mutations => {
                if (localStorage.getItem('berkeos_tts_enabled') !== 'true') return;
                mutations.forEach(m => {
                    m.addedNodes.forEach(node => {
                        if (node.nodeType === 1 && node.classList && node.classList.contains('msg') && node.classList.contains('ai')) {
                            const text = (node.textContent || '').trim();
                            if (text && 'speechSynthesis' in window) {
                                const utter = new SpeechSynthesisUtterance(text.slice(0, 400));
                                utter.lang = 'tr-TR';
                                speechSynthesis.speak(utter);
                            }
                        }
                    });
                });
            });
            observer.observe(chatBody, { childList: true });
        }
