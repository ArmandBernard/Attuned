import { createRoute, lazyRouteComponent } from "@tanstack/react-router";
import { rootRoute } from "@root/routing/rootRoute.tsx";
import { validateAlbumSearch } from "@root/routing/albumSearch.ts";

export const albumsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/albums",
  validateSearch: validateAlbumSearch,
  component: lazyRouteComponent(
    () => import("@views/albums/AlbumsView.tsx"),
    "AlbumsView",
  ),
});
