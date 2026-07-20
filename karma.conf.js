const puppeteer = require('puppeteer');

module.exports = function (config) {
  // Usamos una función asíncrona autoejecutable (IIFE) para resolver la promesa del path
  (async () => {
    process.env.CHROME_BIN = await puppeteer.executablePath();
  })();

  config.set({
    basePath: '',
    frameworks: ['jasmine', '@angular-devkit/build-angular'],
    plugins: [
      require('karma-jasmine'),
      require('karma-chrome-launcher'),
      require('@angular-devkit/build-angular/plugins/karma')
    ],
    client: {
      jasmine: {},
      clearContext: false
    },
    reporters: ['progress'],
    browsers: ['Chrome_Headless_NoSandbox'],
    customLaunchers: {
      Chrome_Headless_NoSandbox: {
        base: 'ChromeHeadless',
        flags: [
          '--headless=new',
          '--no-sandbox',
          '--disable-dev-shm-usage',
          '--incognito',
          '--disable-gpu',
          '--remote-debugging-port=9222'
        ]
      }
    },
    restartOnFileChange: false,
    singleRun: true,
    autoWatch: false,
    browserNoActivityTimeout: 60000
  });
};
