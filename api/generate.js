// 文件路径: /api/generate.js

export default async function handler(request, response) {
    // 只接受POST请求
    if (request.method !== 'POST') {
        return response.status(405).json({ message: 'Only POST requests are allowed' });
    }

    const { fullPrompt } = request.body;
    const apiKey = process.env.GEMINI_API_KEY; // 从Vercel的环境变量安全地获取API密钥

    if (!fullPrompt) {
        return response.status(400).json({ message: 'Prompt is required' });
    }
    if (!apiKey) {
        return response.status(500).json({ message: 'API key not configured on server' });
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro-latest:generateContent?key=${apiKey}`;

    try {
        const apiResponse = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: fullPrompt }] }],
            }),
        });

        if (!apiResponse.ok) {
            const errorData = await apiResponse.json();
            console.error('Google API Error:', errorData);
            return response.status(apiResponse.status).json({ message: 'Error from Google API', details: errorData });
        }

        const data = await apiResponse.json();

        // 检查是否有有效的回复内容
        if (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts && data.candidates[0].content.parts[0]) {
             const aiText = data.candidates[0].content.parts[0].text;
             response.status(200).json({ reply: aiText });
        } else {
            // 如果AI因安全或其他原因没有返回内容
            console.error('No content returned from API:', data);
            response.status(200).json({ reply: "（AI因内容安全或其他原因未能生成回复，请尝试更换提问。）" });
        }

    } catch (error) {
        console.error('Server Error:', error);
        response.status(500).json({ message: 'Internal Server Error', details: error.message });
    }
}