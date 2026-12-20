import { createRoute, lazyRouteComponent } from "@tanstack/react-router";
import { rootRoute } from "./rootRoute.tsx";
import { validateAlbumSearch } from "@root/routing/albumSearch.ts";

export const allTracksRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "allTracks",
  validateSearch: validateAlbumSearch,
  component: lazyRouteComponent(
    () => import("@views/playlists/AllTracksRouteView.tsx"),
    "AllTracksRouteView",
  ),
});
