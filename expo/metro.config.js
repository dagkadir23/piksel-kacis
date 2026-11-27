// html uzantısını varlık (asset) olarak tanıt: oyun.html expo-asset ile yüklenir
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('html');

module.exports = config;
