module.exports = (config) => {
  config.set({
    frameworks: ['jasmine'],
    files: [{ pattern: '.test-dist/tests.iife.js', watched: false }],
    plugins: [
      require('karma-jasmine'),
      require('karma-jsdom-launcher'),
      require('karma-coverage'),
    ],
    browsers: ['jsdom'],
    reporters: ['progress', 'coverage'],
    singleRun: true,
    coverageReporter: {
      dir: 'coverage/frontend',
      reporters: [
        { type: 'text-summary' },
        { type: 'html', subdir: 'html' },
        { type: 'lcovonly', subdir: '.', file: 'lcov.info' },
      ],
      check: {
        global: {
          statements: 90,
          branches: 85,
          functions: 90,
          lines: 90,
        },
      },
    },
    client: {
      jasmine: {
        random: false,
      },
    },
  });
};
