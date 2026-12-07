import React, { useEffect, useMemo } from 'react';

import {
  MapContainer, TileLayer, Marker, Popup,
} from 'react-leaflet';

import { BarLoader } from 'react-spinners';
import { userTileProvider } from '../../lib/leaflet-wca/providers';
import { redMarker, blueMarker } from '../../lib/leaflet-wca/markers';
import ResizeMapIFrame from '../../lib/utils/leaflet-iframe';
import 'leaflet/dist/leaflet.css';
import { isProbablyOver } from '../../lib/utils/competition-table';
import { competitionUrl } from '../../lib/requests/routes.js.erb';
import { dateRange } from '../../lib/utils/dates';

// Limit number of markers on map, especially for "All Past Competitions"
const MAP_DISPLAY_LIMIT = 500;

// Competitions held at the same coordinates share a single marker.
function groupByLocation(competitions) {
  const groups = new Map();
  competitions.forEach((comp) => {
    const key = `${comp.latitude_degrees},${comp.longitude_degrees}`;
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        position: { lat: comp.latitude_degrees, lng: comp.longitude_degrees },
        comps: [],
      });
    }
    groups.get(key).comps.push(comp);
  });
  return [...groups.values()];
}

function MapView({
  competitions,
  isLoading,
  fetchMoreCompetitions,
  hasMoreCompsToLoad,
}) {
  useEffect(() => {
    if (hasMoreCompsToLoad && competitions?.length < MAP_DISPLAY_LIMIT && !isLoading) {
      fetchMoreCompetitions();
    }
  }, [
    hasMoreCompsToLoad,
    competitions,
    isLoading,
    fetchMoreCompetitions,
  ]);

  const provider = userTileProvider;

  const locations = useMemo(
    () => groupByLocation(competitions?.slice(0, MAP_DISPLAY_LIMIT) ?? []),
    [competitions],
  );

  return (
    <div name="competitions-map">
      <MapContainer
        center={[0, 0]}
        zoom={2}
        scrollWheelZoom
        style={{ height: '400px', width: '100%' }}
      >
        <ResizeMapIFrame />
        <TileLayer url={provider.url} attribution={provider.attribution} />
        {locations.map(({ key, position, comps }) => (
          <Marker
            key={key}
            position={position}
            // Red (upcoming) wins if at least one competition at this location is not over yet.
            icon={comps.every(isProbablyOver) ? blueMarker : redMarker}
            title={comps.map((comp) => comp.name).join('\n')}
          >
            <Popup>
              {comps.map((comp, index) => (
                <React.Fragment key={comp.id}>
                  {index > 0 && <hr style={{ margin: '0.5em 0' }} />}
                  <a href={competitionUrl(comp.id)}>{comp.name}</a>
                  <br />
                  {`${dateRange(comp.start_date, comp.end_date)} - ${comp.city}`}
                </React.Fragment>
              ))}
            </Popup>
          </Marker>
        ))}
      </MapContainer>
      <BarLoader loading={isLoading} cssOverride={{ width: '100%' }} />
    </div>
  );
}

export default MapView;
