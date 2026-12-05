
BerkeOS.registerPlugin({
    id: 'weather-widget',
    name: t('weather.plugin_name', 'Hava Durumu'),
    init: function() {
        console.log('Hava durumu eklentisi yüklendi!');
    },
    render: function() {
        setTimeout(() => WeatherService.ensureFresh(), 0);
        return `<div class="wx-live wx-compact" data-weather-live="compact" onclick="WeatherService.onClick()" title="${Security.escapeHtml(t('wx.refresh', 'Yenile'))}">${WeatherService.renderInner('compact')}</div>`;
    }
});
