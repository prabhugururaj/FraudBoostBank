module.exports = {
    name: 'fraud-ai-detection',
    script: 'serve',
    namespace: 'fraud-ai-detection',
    env: {
        PM2_SERVE_PATH: './dist',
        PM2_SERVE_PORT: 9090,
        PM2_SERVE_SPA: 'true',
        PM2_SERVE_HOMEPAGE: '/index.html',
    },
};
