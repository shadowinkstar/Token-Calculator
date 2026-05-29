import { useCallback, useEffect, useState } from 'react';
import { Layout } from './components/Layout';
import { ModelInput } from './components/ModelInput';
import { TextInput } from './components/TextInput';
import { TokenVisualizer } from './components/TokenVisualizer';
import { StatsBar } from './components/StatsBar';
import { SpecialTokensPanel } from './components/SpecialTokensPanel';
import { ChatTemplateViewer } from './components/ChatTemplateViewer';
import { TemplateAnalyzer } from './components/TemplateAnalyzer';
import { ChatTemplateRenderer } from './components/ChatTemplateRenderer';
import { useModel } from './hooks/useModel';
import { useTokenization } from './hooks/useTokenization';
import { useChatTemplate } from './hooks/useChatTemplate';
import { useLanguage } from './i18n/context';
import type { SourceType } from './types';

type TabId = 'tokenizer' | 'template';

export default function App() {
  const { tr } = useLanguage();
  const [activeTab, setActiveTab] = useState<TabId>('tokenizer');
  const [templateOptions, setTemplateOptions] = useState<Record<string, unknown>>({});

  const model = useModel();
  const tokenization = useTokenization();
  const chatTemplate = useChatTemplate();

  useEffect(() => {
    if (model.status === 'ready' && model.modelInfo?.has_chat_template) {
      chatTemplate.fetchTemplate(model.modelId, model.source);
    }
  }, [model.status, model.modelInfo?.has_chat_template]);

  const handleSelectCached = useCallback((modelId: string, source: SourceType) => {
    model.setModelId(modelId);
    model.setSource(source);
    model.download(modelId, source);
  }, [model.download, model.setModelId, model.setSource]);

  const handleSelectTrending = useCallback(async (modelId: string) => {
    model.setModelId(modelId);
    // Try ModelScope first (faster in China), fallback to HuggingFace
    const ok = await model.download(modelId, 'modelscope');
    if (!ok) {
      model.download(modelId, 'huggingface');
    }
  }, [model.download, model.setModelId]);

  const handleTokenize = useCallback(() => {
    tokenization.tokenize(model.modelId, model.source);
  }, [tokenization.tokenize, model.modelId, model.source]);

  const handleRenderTokenize = useCallback((extraVars?: Record<string, unknown>) => {
    chatTemplate.renderAndTokenize(model.modelId, model.source, extraVars);
  }, [chatTemplate.renderAndTokenize, model.modelId, model.source]);

  const modelReady = model.status === 'ready';
  const hasTokens = tokenization.tokens.length > 0;

  return (
    <Layout>
      <div className="tab-layout">
        <nav className="tab-nav">
          <button className={`tab-btn ${activeTab === 'tokenizer' ? 'tab-btn--active' : ''}`} onClick={() => setActiveTab('tokenizer')}>
            <span className="tab-btn__icon">◫</span>
            <span className="tab-btn__label">{tr('tab.tokenizer')}</span>
          </button>
          <button className={`tab-btn ${activeTab === 'template' ? 'tab-btn--active' : ''}`} onClick={() => setActiveTab('template')} disabled={!chatTemplate.template?.has_template}>
            <span className="tab-btn__icon">{'{}'}</span>
            <span className="tab-btn__label">{tr('tab.chatTemplate')}</span>
            {chatTemplate.template?.has_template && <span className="tab-btn__dot" />}
          </button>
        </nav>

        <div className="tab-content">
          {activeTab === 'tokenizer' && (
            <div className="tab-content__inner">
              <ModelInput
                modelId={model.modelId} source={model.source} status={model.status}
                modelInfo={model.modelInfo} error={model.error}
                onModelIdChange={model.setModelId} onSourceChange={model.setSource}
                onDownload={() => model.download()} onSelectCached={handleSelectCached}
                onSelectTrending={handleSelectTrending}
              />
              <TextInput
                text={tokenization.text} status={tokenization.status}
                error={tokenization.error} disabled={!modelReady}
                onTextChange={tokenization.setText} onTokenize={handleTokenize}
                onClear={tokenization.clearTokens}
              />
              {hasTokens && (
                <>
                  <StatsBar numTokens={tokenization.numTokens} numChars={tokenization.numChars}
                    elapsedMs={tokenization.elapsedMs} modelId={model.modelId} />
                  <section className="card">
                    <h2 className="card__title"><span className="step-num">3</span> {tr('step.tokenViz')}</h2>
                    <TokenVisualizer tokens={tokenization.tokens} inputText={tokenization.text} />
                  </section>
                </>
              )}
              {model.modelInfo && (
                <section className="card card--compact">
                  <h2 className="card__title">{tr('modelInfo.title')}</h2>
                  <div className="info-list">
                    {model.modelInfo.tokenizer_type && <div className="info-list__item"><span className="info-list__label">{tr('modelInfo.type')}</span><span>{model.modelInfo.tokenizer_type}</span></div>}
                    {model.modelInfo.vocab_size && <div className="info-list__item"><span className="info-list__label">{tr('modelInfo.vocabSize')}</span><span>{model.modelInfo.vocab_size.toLocaleString()}</span></div>}
                    <div className="info-list__item"><span className="info-list__label">{tr('modelInfo.files')}</span><span>{model.modelInfo.files.length}</span></div>
                    <div className="info-list__item"><span className="info-list__label">{tr('modelInfo.chatTemplate')}</span><span>{model.modelInfo.has_chat_template ? tr('boolean.yes') : tr('boolean.no')}</span></div>
                  </div>
                </section>
              )}
              {chatTemplate.specialTokens && <SpecialTokensPanel data={chatTemplate.specialTokens} />}
            </div>
          )}

          {activeTab === 'template' && (
            <div className="tab-content__inner">
              <div className="template-layout">
                <div className="template-layout__left">
                  <ChatTemplateViewer template={chatTemplate.template} />
                  {chatTemplate.template?.template && (
                    <section className="card">
                      <TemplateAnalyzer templateStr={chatTemplate.template.template} onOptionsChange={setTemplateOptions} />
                    </section>
                  )}
                </div>
                <div className="template-layout__right">
                  <ChatTemplateRenderer
                    messages={chatTemplate.messages} modelId={model.modelId} source={model.source}
                    hasTemplate={chatTemplate.template?.has_template ?? false}
                    status={chatTemplate.status} error={chatTemplate.error}
                    renderedPrompt={chatTemplate.renderedPrompt} promptTokens={chatTemplate.promptTokens}
                    numTokens={chatTemplate.numTokens} renderElapsedMs={chatTemplate.renderElapsedMs}
                    tokenizeElapsedMs={chatTemplate.tokenizeElapsedMs} templateOptions={templateOptions}
                    onAddMessage={chatTemplate.addMessage} onUpdateMessage={chatTemplate.updateMessage}
                    onRemoveMessage={chatTemplate.removeMessage} onRenderTokenize={handleRenderTokenize}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
