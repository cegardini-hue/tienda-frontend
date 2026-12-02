module.exports = (config) => {
  config.set({
    frameworks: ['jasmine'],
    files: [{ pattern: '.test-dist/tests.iife.js', watched: false }],
    plugins: [
      require('karma-jasmine'),
      require('karma-jsdom-launcher'),
    ],
    browsers: ['jsdom'],
    reporters: ['progress'],
    singleRun: true,
    client: {
      jasmine: {
        random: false,
      },
    },
  });
};
