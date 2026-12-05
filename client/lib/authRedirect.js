export function getPostAuthPath() {
  const requestedPath = new URLSearchParams(window.location.search).get("redirect");
  if (requestedPath?.startsWith("/") && !requestedPath.startsWith("//")) {
    return requestedPath;
  }
  return "/lobby";
}
