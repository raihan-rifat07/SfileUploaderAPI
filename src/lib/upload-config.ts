// Upload rules copied from the live site's own public config
// (window.uploadConfig + window.banned on sfile.co home, 2026-11-30).
// This is the provider's published allow/deny list, not a guess.
// maxUploadBytes there is 262144000 (250 MB); the marketing copy on the
// same page says 100 MB for guests, the enforced config says 250 MB.

export const ALLOWED_EXTENSIONS: string[] = ["ktr","gif","jpg","png","bmp","jar","jad","apk","mid","jpeg","gz","tar","txt","ttf","pdf","doc","docx","cab","bin","csv","css","dll","dmg","dwg","psd","raw","svg","tiff","eps","ai","indd","webp","ico","iso","js","ehi","ehil","midi","ktc","ktcu","ktcf","acm","ovpn","epro","twk","vcf","swf","acl","xml","lua","m3u","zip","otf","mcpack","mcworld","hc","tls","viz","json","npv2","npv3","npv4","pnv4","tnl","garuda","hat","v2","nm","bussidmod","ssh","sks","ssc","pptx","pb","ziv","srt","rar","xlsx","rtf","xapk","apks","7z","dark","epub","1ftnl"];

export const BANNED_WORDS: string[] = ["spam","malware","brutal","gacor","sex","porn","bugil","ngewe","bokep","fuck","bangsat","xxx","perkosa","perawan","edan","oplosan","hack","memek","muncrat","ngentot","itil","telanjang","mesum","kontol","montok","bacol","xvideos","xvideo","crot","tocil","pentil","bocah","bocil","anak","adik","adek","dick","babi","toge","sange","colmek","doge","faucet","viral","pink","hentai","mulus","masturb","avengers","cewek","cheat","crack","hax","siswi","remas","bitcoin","tante","abg","coli","selingkuh","klik","click","ngocok","loli","jav","smp","toto","judi","lotre","dedek","ibispaint","chat gpt","chatgpt","vsco","nurul","hidayah"];

export function fileExtension(filename: string): string {
  const parts = filename.toLowerCase().split(".");
  return parts.length > 1 ? (parts.pop() || "") : "";
}

export function isAllowedExtension(filename: string): boolean {
  return ALLOWED_EXTENSIONS.includes(fileExtension(filename));
}

export function findBannedWord(text: string): string | undefined {
  const lower = (text || "").toLowerCase();
  return BANNED_WORDS.find((w) => w && lower.includes(w));
}

// Flow.js default identifier: size + "-" + name with everything except
// [0-9a-zA-Z_-] REMOVED (the old code replaced them with "_").
export function buildIdentifier(filename: string, fileSize: number): string {
  const cleaned = filename.replace(/[^0-9a-zA-Z_-]/g, "");
  return `${fileSize}-${cleaned}`;
}

// Returns an error message when the file may not be uploaded, else undefined.
export function validateUpload(filename: string, description: string): string | undefined {
  if (!isAllowedExtension(filename)) return `The .${fileExtension(filename) || "?"} file type is not allowed by the provider.`;
  const hit = findBannedWord(filename) || findBannedWord(description);
  if (hit) return `The word "${hit}" is not allowed by the provider.`;
  return undefined;
}
