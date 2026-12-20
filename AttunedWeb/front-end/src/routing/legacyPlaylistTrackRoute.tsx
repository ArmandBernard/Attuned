import { createRoute, notFound, redirect } from "@tanstack/react-router";
import { playlistRoute } from "@root/routing/playlistsRoute.tsx";

// A track under a playlist used to be at /playlists/$playlistId/$trackId, and is now under "tracks", so that a word in
// that place isn't taken for a track. Links that were saved or shared still work by going to where it is now.
export const legacyPlaylistTrackRoute = createRoute({
  getParentRoute: () => playlistRoute,
  path: "$trackId",
  beforeLoad: ({ params, search }) => {
    // it was only ever an id, so anything else is a page that never existed
    if (!/^\d+$/.test(params.trackId)) {
      throw notFound();
    }

    throw redirect({
      to: "/playlists/$playlistId/tracks/$trackId",
      params,
      search,
      replace: true,
    });
  },
});
