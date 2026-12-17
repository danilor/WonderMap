import { useCallback, useEffect, useRef, useState } from 'react';
import { deleteMap, listMaps, loadMap, saveMap } from '../api/maps';
import type { MapSummary } from '../api/maps';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { documentFromJson, documentToJson, makeId } from '../model/document';
import { downloadText, projectFileName } from '../utils/files';
import { whenIdle } from '../utils/idle';
import { navigate } from '../utils/router';
import { MapCard } from './home/MapCard';
import { NewWorldDialog } from './home/NewWorldDialog';
import type { RandomWorldDialog } from './home/RandomWorldDialog';
import { ExampleMaps } from './home/ExampleMaps';

const message = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);

/** `#/`: the library of saved maps. */
export function HomePage() {
  const [maps, setMaps] = useState<MapSummary[] | null>(null);
  const [offline, setOffline] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [opening, setOpening] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  // The random world maker draws its own pictures of the land, so its code is fetched when it is first wanted.
  const [RandomWorld, setRandomWorld] = useState<typeof RandomWorldDialog | null>(null);
  const [randomizing, setRandomizing] = useState(false);
  const [doomed, setDoomed] = useState<MapSummary | null>(null);
  const [confirming, setConfirming] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const noticeBox = useRef<HTMLDivElement>(null);

  const showMaps = useCallback((list: MapSummary[]) => {
    setMaps([...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
    setOffline(null);
  }, []);
  const showFailure = useCallback((e: unknown) => {
    setOffline(message(e, 'The maps could not be loaded.'));
    setMaps((prev) => prev ?? []);
  }, []);
  const refresh = useCallback(() => listMaps().then(showMaps, showFailure), [showMaps, showFailure]);

  useEffect(() => {
    let alive = true;
    listMaps().then(
      (list) => alive && showMaps(list),
      (e: unknown) => alive && showFailure(e),
    );
    return () => {
      alive = false;
    };
  }, [showMaps, showFailure]);

  // The example maps are further down the page than the message that says one could not be opened.
  useEffect(() => {
    if (notice) noticeBox.current?.scrollIntoView({ block: 'nearest' });
  }, [notice]);

  // Opening a map is the likeliest next step from here, so the studio (and the art) is fetched while the browser is idle.
  useEffect(() => {
    whenIdle(() => void import('./EditorPage').catch(() => undefined));
    whenIdle(() => void import('./home/RandomWorldDialog').catch(() => undefined));
  }, []);

  async function openRandomWorld() {
    setNotice(null);
    try {
      const loaded = await import('./home/RandomWorldDialog');
      setRandomWorld(() => loaded.RandomWorldDialog);
      setRandomizing(true);
    } catch (e) {
      setNotice(`The random world maker could not be loaded: ${message(e, 'unknown error')}`);
    }
  }

  async function importText(text: string, label: string) {
    setNotice(null);
    try {
      // A copy gets its own id, so importing never overwrites a map that already exists.
      const doc = { ...documentFromJson(text), id: makeId() };
      // The renderer brings all the art with it, so it is only fetched when there is a picture to draw.
      const thumbnail = await import('../engine/exportMap').then((m) => m.renderThumbnail(doc)).catch(() => undefined);
      await saveMap(doc, thumbnail);
      navigate(`/editor/${doc.id}`);
    } catch (e) {
      setNotice(`${label} could not be imported: ${message(e, 'unknown error')}`);
    }
  }

  async function openExample(slug: string, label: string) {
    setOpening(slug);
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}samples/${slug}.wondermap.json`);
      if (!res.ok) throw new Error(`The server answered ${res.status}.`);
      await importText(await res.text(), label);
    } catch (e) {
      setNotice(`${label} could not be loaded: ${message(e, 'unknown error')}`);
    } finally {
      setOpening(null);
    }
  }

  async function download(map: MapSummary) {
    setNotice(null);
    try {
      const doc = await loadMap(map.id);
      downloadText(documentToJson(doc), projectFileName(doc.name));
    } catch (e) {
      setNotice(message(e, 'The project file could not be downloaded.'));
    }
  }

  async function remove(map: MapSummary) {
    setConfirming(false);
    try {
      await deleteMap(map.id);
    } catch (e) {
      setNotice(message(e, 'The map could not be deleted.'));
    }
    await refresh();
  }

  return (
    <div className="home" data-testid="home">
      <header className="home-hero">
        <div className="home-hero-inner">
          <h1 className="home-title">
            <i className="bi bi-compass me-3" />
            WonderMap
          </h1>
          <p className="home-tagline">Paint the lands, seas and cities of your fantasy world, then export it as a picture for your table.</p>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary btn-lg" onClick={() => setCreating(true)} data-testid="new-world">
              <i className="bi bi-plus-lg me-2" />
              New world
            </button>
            <button type="button" className="btn btn-outline-light btn-lg" onClick={() => void openRandomWorld()} data-testid="random-world">
              <i className="bi bi-dice-5 me-2" />
              Random world
            </button>
            <button type="button" className="btn btn-outline-light btn-lg" onClick={() => fileInput.current?.click()} data-testid="import-project">
              <i className="bi bi-upload me-2" />
              Open a project file
            </button>
            <button
              type="button"
              className="btn btn-outline-light btn-lg"
              onClick={() => void openExample('aldoria', 'The sample world')}
              disabled={opening !== null}
              data-testid="open-sample"
            >
              <i className="bi bi-stars me-2" />
              Sample world
            </button>
            <a className="btn btn-outline-light btn-lg" href="#/gallery">
              <i className="bi bi-images me-2" />
              Art gallery
            </a>
            <a className="btn btn-outline-light btn-lg" href="#/story" data-testid="story-link">
              <i className="bi bi-book me-2" />
              The Legend
            </a>
          </div>
          <input
            ref={fileInput}
            type="file"
            accept=".json,application/json"
            hidden
            data-testid="import-input"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) void file.text().then((text) => importText(text, `"${file.name}"`), () => setNotice(`"${file.name}" could not be read.`));
            }}
          />
        </div>
      </header>

      <main className="home-main">
        {offline && (
          <div className="alert alert-warning d-flex align-items-center gap-3" role="alert" data-testid="offline">
            <i className="bi bi-wifi-off fs-4" />
            <span className="flex-grow-1">{offline}</span>
            <button type="button" className="btn btn-sm btn-outline-light" onClick={() => void refresh()}>
              Try again
            </button>
          </div>
        )}
        {notice && (
          <div ref={noticeBox} className="alert alert-danger d-flex align-items-center gap-3" role="alert">
            <span className="flex-grow-1">{notice}</span>
            <button type="button" className="btn-close" aria-label="Dismiss" onClick={() => setNotice(null)} />
          </div>
        )}

        <h2 className="home-heading">Your maps</h2>
        {maps === null ? (
          <div className="text-center py-5">
            <div className="spinner-border text-warning" role="status" />
          </div>
        ) : (
          <>
            <div className="map-grid" data-testid="map-grid">
              <button type="button" className="map-card new-card" onClick={() => setCreating(true)}>
                <i className="bi bi-plus-circle" />
                <span>New world</span>
              </button>
              {maps.map((m) => (
                <MapCard
                  key={m.id}
                  map={m}
                  onDownload={() => void download(m)}
                  onDelete={() => {
                    setDoomed(m);
                    setConfirming(true);
                  }}
                />
              ))}
            </div>
            {maps.length === 0 && !offline && <p className="empty-note">Nothing here yet. Create your first world and start painting, or open one of the example maps below to look around.</p>}
          </>
        )}

        <ExampleMaps opening={opening} onOpen={(example) => void openExample(example.slug, example.name)} />
      </main>

      <NewWorldDialog show={creating} onHide={() => setCreating(false)} />
      {RandomWorld && <RandomWorld show={randomizing} onHide={() => setRandomizing(false)} />}
      <ConfirmDialog
        show={confirming}
        title="Delete this map?"
        confirmLabel="Delete"
        danger
        onConfirm={() => doomed && void remove(doomed)}
        onCancel={() => setConfirming(false)}
      >
        <strong>{doomed?.name}</strong> will be removed for good. Download its project file first if you may want it back.
      </ConfirmDialog>
    </div>
  );
}
