// DOM要素の取得
const zipcodeInput = document.getElementById('zipcode');
const searchBtn = document.getElementById('searchBtn');
const resultDiv = document.getElementById('result');
const errorDiv = document.getElementById('error');
const mapContainer = document.getElementById('mapContainer');

// 郵便番号APIのURL (zipcloud API)
const API_URL = 'https://zipcloud.ibsnet.co.jp/api/search';

// 地図の初期化
let map = null;
let marker = null;

// 検索ボタンのクリックイベント
searchBtn.addEventListener('click', searchAddress);

// Enterキーでも検索できるようにする
zipcodeInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        searchAddress();
    }
});

// 数字のみ入力可能にする
zipcodeInput.addEventListener('input', (e) => {
    e.target.value = e.target.value.replace(/[^0-9]/g, '');
});

// 住所検索関数
async function searchAddress() {
    const zipcode = zipcodeInput.value.trim();
    
    // 結果とエラーをクリア
    resultDiv.classList.remove('show');
    errorDiv.classList.remove('show');
    mapContainer.classList.remove('show');
    
    // バリデーション
    if (!zipcode) {
        showError('郵便番号を入力してください');
        return;
    }
    
    if (zipcode.length !== 7) {
        showError('郵便番号は7桁で入力してください');
        return;
    }
    
    // ローディング表示
    searchBtn.textContent = '検索中...';
    searchBtn.disabled = true;
    
    try {
        // APIリクエスト
        const response = await fetch(`${API_URL}?zipcode=${zipcode}`);
        const data = await response.json();
        
        // エラーチェック
        if (data.status !== 200) {
            showError('APIエラーが発生しました');
            return;
        }
        
        if (!data.results || data.results.length === 0) {
            showError('該当する住所が見つかりませんでした');
            return;
        }
        
        // 結果を表示
        displayResults(data.results);
        
        // 地図を表示
        displayMap(data.results[0]);
        
    } catch (error) {
        showError('通信エラーが発生しました: ' + error.message);
    } finally {
        // ボタンを元に戻す
        searchBtn.textContent = '検索';
        searchBtn.disabled = false;
    }
}

// 結果表示関数
function displayResults(results) {
    let html = '<h2>検索結果</h2>';
    
    results.forEach((result, index) => {
        const address = `${result.address1}${result.address2}${result.address3}`;
        const kana = `${result.kana1}${result.kana2}${result.kana3}`;
        
        html += `
            ${index > 0 ? '<hr style="margin: 15px 0; border: none; border-top: 1px solid #ddd;">' : ''}
            <p><strong>郵便番号:</strong> 〒${result.zipcode}</p>
            <p><strong>住所:</strong> ${address}</p>
            <p><strong>よみがな:</strong> ${kana}</p>
        `;
    });
    
    resultDiv.innerHTML = html;
    resultDiv.classList.add('show');
}

// エラー表示関数
function showError(message) {
    errorDiv.textContent = message;
    errorDiv.classList.add('show');
}

// 地図表示関数
async function displayMap(addressData) {
    const fullAddress = `${addressData.address1}${addressData.address2}${addressData.address3}`;
    
    try {
        // Nominatim APIを使用してジオコーディング（住所から緯度経度を取得）
        const geocodeUrl = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(fullAddress)}&limit=1`;
        const response = await fetch(geocodeUrl, {
            headers: {
                'User-Agent': 'Zipcode Search App'
            }
        });
        const geocodeData = await response.json();
        
        if (geocodeData.length === 0) {
            console.error('地図の位置情報が取得できませんでした');
            return;
        }
        
        const lat = parseFloat(geocodeData[0].lat);
        const lon = parseFloat(geocodeData[0].lon);
        
        // 地図コンテナを表示
        mapContainer.classList.add('show');
        
        // 既存の地図がある場合は削除
        if (map) {
            map.remove();
        }
        
        // 地図を初期化
        map = L.map('map').setView([lat, lon], 15);
        
        // OpenStreetMapタイルレイヤーを追加
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
            maxZoom: 19
        }).addTo(map);
        
        // マーカーを追加
        marker = L.marker([lat, lon]).addTo(map);
        marker.bindPopup(`<b>${fullAddress}</b><br>〒${addressData.zipcode}`).openPopup();
        
    } catch (error) {
        console.error('地図の表示に失敗しました:', error);
    }
}
