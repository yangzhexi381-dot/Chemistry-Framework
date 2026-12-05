import('./reader.mjs?v=5')
  .then(({ start }) => start())
  .catch(error => {
    console.error('CF Literature initialization failed', error);
    const message = document.getElementById('message');
    if (!document.getElementById('import-button').disabled) {
      message.textContent = '上次打开的文献加载失败。可以重新导入或从文献库选择文件。';
      return;
    }
    message.textContent = '阅读器未能启动。请联网重新打开此页，或用系统 Chrome / Safari 打开。'
      + (error?.message ? '（' + error.message + '）' : '');
  });
