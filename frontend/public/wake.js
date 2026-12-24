// Only handle subsequent homepage visits. Never cache HTML, account data or API responses.
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (
    request.mode !== "navigate" ||
    request.method !== "GET" ||
    request.url !== self.location.origin + "/"
  )
    return;
  event.respondWith(
    Promise.race([
      fetch(request)
        .then((response) =>
          response.ok && response.headers.has("X-Silai-Home")
            ? response
            : waitingPage(),
        )
        .catch(waitingPage),
      new Promise((resolve) => setTimeout(() => resolve(waitingPage()), 3000)),
    ]),
  );
});

function waitingPage() {
  return new Response(
    `<!doctype html><html lang="en"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>VastraIQ</title>
    <link rel="icon" href="/favicon.png" type="image/png">
    <style>
      body{margin:0;min-height:100svh;display:grid;place-items:center;background:#fffaf5;color:#1e3151;
           text-align:center;font:18px/1.6 system-ui,sans-serif}
      main{max-width:28em;padding:2rem}h1{font:600 3rem Georgia,serif}
      a{color:#80253b}h1{border-bottom:2px dashed #d39725;padding-bottom:.5em}
    </style>
    <main><h1>VastraIQ</h1>
    <p role="status">Opening the studio. This can take a minute.</p>
    <a href="/?awake=1">Try again</a></main>
    <script>
      const copy=[
        ["en","Opening the studio. This can take a minute.","Try again","Check your connection and try again."],
        ["hi","स्टूडियो खुल रहा है। एक मिनट लग सकता है।","फिर कोशिश करें","इंटरनेट जाँचें और फिर कोशिश करें।"],
        ["mr","स्टुडिओ उघडत आहे. एक मिनिट लागू शकते.","पुन्हा प्रयत्न करा","इंटरनेट तपासा आणि पुन्हा प्रयत्न करा."]
      ];
      let index=0;
      try {index=Number(localStorage.getItem("language"))} catch {}
      const [lang,message,retry,unavailable]=copy[index]||copy[0];
      document.documentElement.lang=lang;
      document.querySelector("p").textContent=message;
      document.querySelector("a").textContent=retry;
      const deadline=Date.now()+100000;
      async function check() {
        try {
          const response=await fetch("/",{method:"HEAD",cache:"no-store",signal:AbortSignal.timeout(8000)});
          if(response.ok && response.headers.has("X-Silai-Home")){
            location.replace("/?awake=1");
            return;
          }
        } catch {}
        if(Date.now()<deadline) setTimeout(check,4000);
        else {
          document.querySelector("p").textContent=unavailable;
        }
      }
      setTimeout(check,2000);
    </script></html>`,
    {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      },
    },
  );
}
