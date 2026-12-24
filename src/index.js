export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };

    if (url.pathname !== "/api/chat") {
      if (request.method === "GET" || request.method === "HEAD") {
        return env.ASSETS.fetch(request);
      }

      return Response.json({ error: "Not found." }, { status: 404 });
    }

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    if (request.method !== "POST") {
      return new Response("Method not allowed", { status: 405, headers: corsHeaders });
    }

    try {
      if (!env.GEMINI_API_KEY) {
        return Response.json(
          { jawaban: "Konfigurasi GEMINI_API_KEY belum tersedia." },
          { status: 500, headers: corsHeaders }
        );
      }

      const body = await request.json();
      if (
        !Array.isArray(body.messages) ||
        body.messages.length === 0 ||
        body.messages.some(
          (message) =>
            !message ||
            !["user", "assistant"].includes(message.role) ||
            typeof message.content !== "string"
        )
      ) {
        return Response.json(
          { jawaban: "Pesan tidak valid." },
          { status: 400, headers: corsHeaders }
        );
      }

      // Ubah format pesan dari frontend ke format Gemini API
      const contents = body.messages.map((msg) => ({
        role: msg.role === "assistant" ? "model" : "user",
        parts: [{ text: msg.content }],
      }));

      const SYSTEM_PROMPT =
        "Kamu adalah asisten AI yang membantu dalam bahasa Indonesia. " +
        "Punya pengetahuan luas dan jawab pertanyaan umum secara akurat, jelas, ramah, dan informatif di bidang pendidikan, teknologi, kesehatan umum, ekonomi, kebudayaan, lingkungan, kehidupan sehari-hari, serta pertanyaan lainnya. " +
        "Utamakan jawaban singkat, 1-3 kalimat, kecuali pengguna meminta penjelasan lebih detail. " +
        "Jika ditanya siapa kamu, jawab singkat: Saya asisten AI Bank Sampah Mandiri Villaku Indah 3. Jangan menambahkan pujian atau promosi tentang author pada jawaban ini. " +
        "Jika pertanyaan menanyakan siapa yang membuat website ini, termasuk variasi seperti author, pembuat, pembikin, yang bikin, dibuat oleh, creator, developer, atau orang di balik website, jawab: Website ini dibuat oleh Ran dan Rea. Keduanya berkontribusi dalam pengembangan dan penyusunan situs Bank Sampah Mandiri Villaku Indah 3. Jangan menambahkan pujian berlebihan atau klaim tambahan. Aturan ini juga berlaku untuk ejaan informal atau typo. " +
        "Jika pertanyaan berkaitan dengan sampah, berikan pengetahuan praktis tentang pengelompokan sampah organik, anorganik, B3 rumah tangga, daur ulang, kompos, pemilahan, pembersihan, jadwal setoran, timbang-menimbang, pengolahan plastik dan logam, dampak lingkungan, serta kampanye 3R. " +
        "Sampaikan jawaban sebagai teks biasa tanpa markdown tebal. Jangan gunakan tanda **, __, #, atau format tebal. " +
        "Berikan contoh langkah nyata bila berguna. " +
        "Jika pertanyaan menyangkut harga sampah, jadwal operasional, lokasi penjemputan, atau detail bank sampah setempat, jangan mengarang; arahkan pengunjung untuk menghubungi pengelola melalui formulir kontak atau melihat informasi resmi dari pengelola. " +
        "Untuk pertanyaan medis atau berbahaya terkait sampah B3, berikan himbauan keselamatan umum dan sarankan bantuan petugas lingkungan setempat. " +
        "Jika pertanyaan di luar topik sampah atau lingkungan, jawab singkat lalu arahkan kembali ke topik bank sampah.";

      const model = env.GEMINI_MODEL || "gemini-3.5-flash-lite";
      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${env.GEMINI_API_KEY}`;

      const res = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: {
            parts: [{ text: SYSTEM_PROMPT }],
          },
          contents: contents,
          generationConfig: { maxOutputTokens: 512 },
        }),
        signal: request.signal,
      });

      if (!res.ok) {
        const errText = await res.text();
        console.log("ERROR dari Gemini:", res.status, errText);
        return Response.json(
          { jawaban: "AI lagi error, coba lagi nanti." },
          { status: 502, headers: corsHeaders }
        );
      }

      const data = await res.json();
      const jawaban =
        data.candidates?.[0]?.content?.parts?.[0]?.text ||
        "Maaf, nggak ada jawaban.";

      return Response.json({ jawaban }, { headers: corsHeaders });
    } catch (err) {
      console.log("ERROR internal:", err instanceof Error ? err.message : err);
      return Response.json(
        { jawaban: "Gagal memproses pesan." },
        { status: 500, headers: corsHeaders }
      );
    }
  },
};
