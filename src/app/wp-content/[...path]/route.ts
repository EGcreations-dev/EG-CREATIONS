// Fichiers de l'ancien site WordPress (photos de la boutique encore présentes dans Google Images) : « 410 Gone »
// indique qu'ils sont supprimés pour de bon, Google les retire de son index plus vite qu'avec une simple 404.
export const dynamic = "force-static";

const gone = () =>
  new Response("Ce fichier de l'ancien site a été supprimé.", {
    status: 410,
    headers: { "content-type": "text/plain; charset=utf-8", "x-robots-tag": "noindex" },
  });

export const GET = gone;
export const HEAD = gone;
