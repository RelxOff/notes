export const ssr = false;

export const load = async ({ params }) => {
  const rawPath = params.path || '';
  const currentPath = rawPath.startsWith('/') ? rawPath : '/' + rawPath;
  console.log('initial load path (only when reloading page):\n', currentPath);

  return {
    currentPath
  };
};
