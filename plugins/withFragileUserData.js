const { withAndroidManifest } = require('@expo/config-plugins');

const withFragileUserData = (config) => {
  return withAndroidManifest(config, (config) => {
    const androidManifest = config.modResults.manifest;
    const application = androidManifest.application[0];
    
    // Add android:hasFragileUserData="true" to the application tag
    application.$['android:hasFragileUserData'] = 'true';
    
    return config;
  });
};

module.exports = withFragileUserData;
