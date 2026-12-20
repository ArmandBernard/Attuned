import { createRoute, lazyRouteComponent } from "@tanstack/react-router";
import { rootRoute } from "./rootRoute.tsx";
import { validateAlbumSearch } from "@root/routing/albumSearch.ts";

export const playlistRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "playlists/$playlistId",
  // an album can be opened over the playlist, which also applies to the track routes under it
  validateSearch: validateAlbumSearch,
  component: lazyRouteComponent(
    () => import("@views/playlists/PlaylistRouteView.tsx"),
    "PlaylistRouteView",
  ),
});
