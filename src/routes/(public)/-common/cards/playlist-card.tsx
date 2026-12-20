import { MusicNotesIcon, ArrowUpRightIcon } from "@phosphor-icons/react";

import { LinkButton } from "@/components/ui/button";
import { Card, CardGroup, CardHeader, CardTitle } from "@/components/ui/card";

import spotifyIcon from "../icons/spotify-icon.svg";

export function PlaylistCard() {
    return (
        <CardGroup>
            <CardHeader variant="flat" className="gap-2">
                <MusicNotesIcon className="size-4 text-muted-foreground" />
                <CardTitle variant="flat">My playlist</CardTitle>
                <img src={spotifyIcon} alt="Spotify" className="ml-auto size-6 shrink-0" />
            </CardHeader>
            <Card variant="flat" className="flex-1 items-start gap-4 p-4">
                <div>
                    <p className="text-sm text-foreground">Chillaxation</p>
                    <p className="text-xs text-muted-foreground">
                        For your soul-catchy music needs.
                    </p>
                </div>
                <LinkButton
                    href="https://open.spotify.com/playlist/1dMyVcy0SHoYBWkT1APhuL"
                    variant="outline"
                    size="sm"
                    target="_blank"
                    rel="noreferrer"
                >
                    Listen on Spotify <ArrowUpRightIcon />
                </LinkButton>
            </Card>
        </CardGroup>
    );
}
