import React, { useState, useEffect, useRef } from 'react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Keyword } from '../lib/types';
import { BusinessCategory } from '../lib/business-categories';
import { calculateCustomerRevenueLoss } from '../lib/competitor-data';
import { MapPin, TrendingDown, Eye, Target, DollarSign, Search, AlertCircle } from 'lucide-react';
import { loadGoogleMapsAPI } from '../lib/google-maps-loader';

interface GoogleMapViewProps {
  category: BusinessCategory | undefined;
  keywords: Keyword[];
  clientLocation?: string;
  clientAddress?: string;
}

const GoogleMapView = React.memo(function GoogleMapView({ category, keywords, clientLocation, clientAddress }: GoogleMapViewProps) {
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [mapsLoaded, setMapsLoaded] = useState(false);
  const [mapsError, setMapsError] = useState<string | null>(null);
  
  // Use ref for the map container to prevent React from removing it
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapWrapperRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<google.maps.Marker[]>([]);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const isInitializedRef = useRef(false);

  // Initialize Google Map using global loader
  useEffect(() => {
    let isMounted = true;

    const initMap = async () => {
      try {
        await loadGoogleMapsAPI();
        
        if (!isMounted) return;

        // Skip if map already initialized
        if (isInitializedRef.current && mapInstanceRef.current) {
          setMap(mapInstanceRef.current);
          setMapsLoaded(true);
          return;
        }

        // Create map container imperatively to isolate from React
        if (!mapContainerRef.current && mapWrapperRef.current) {
          const mapDiv = document.createElement('div');
          mapDiv.id = 'google-map-container-singleton';
          mapDiv.style.width = '100%';
          mapDiv.style.height = '500px';
          mapDiv.style.borderRadius = '8px';
          mapDiv.style.backgroundColor = '#F7F9FB';
          mapWrapperRef.current.appendChild(mapDiv);
          mapContainerRef.current = mapDiv;
        }

        if (!mapContainerRef.current) return;

        // Default center (Los Angeles)
        const center = { lat: 34.0522, lng: -118.2437 };

        const googleMap = new google.maps.Map(mapContainerRef.current, {
          zoom: 12,
          center,
          styles: [
            {
              featureType: 'poi',
              elementType: 'labels',
              stylers: [{ visibility: 'off' }]
            }
          ],
          mapTypeControl: true,
          streetViewControl: true,
          fullscreenControl: true,
        });

        if (isMounted) {
          mapInstanceRef.current = googleMap;
          isInitializedRef.current = true;
          setMap(googleMap);
          setMapsLoaded(true);
        }
      } catch (error) {
        console.error('Error initializing Google Maps:', error);
        if (isMounted) {
          setMapsError('Failed to initialize map');
        }
      }
    };

    if (!isInitializedRef.current && !mapsError) {
      initMap();
    }

    return () => {
      isMounted = false;
      // Never clean up - let the map live forever
    };
  }, [mapsError]);

  // Add markers for keywords
  useEffect(() => {
    if (!map || !clientLocation) return;

    // Clear existing markers safely using ref
    markersRef.current.forEach(marker => {
      try {
        if (marker && marker.setMap) {
          marker.setMap(null);
        }
      } catch (error) {
        // Silently ignore - marker might already be removed
      }
    });
    markersRef.current = [];

    // Geocode the client location
    const geocoder = new google.maps.Geocoder();
    geocoder.geocode({ address: clientLocation }, (results, status) => {
      if (status === 'OK' && results && results[0]) {
        const location = results[0].geometry.location;
        map.setCenter(location);

        // Add main business marker
        const mainMarker = new google.maps.Marker({
          position: location,
          map,
          title: `Your Business - ${clientLocation}`,
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 12,
            fillColor: '#0052CC',
            fillOpacity: 1,
            strokeColor: '#ffffff',
            strokeWeight: 3,
          },
        });

        const infoWindow = new google.maps.InfoWindow({
          content: `
            <div style="padding: 12px; max-width: 300px;">
              <h3 style="margin: 0 0 8px 0; color: #0052CC; font-weight: 700;">Your GMB Location</h3>
              <p style="margin: 0 0 8px 0; color: #475569;">${clientLocation}</p>
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 12px;">
                <div style="background: #F1F5F9; padding: 8px; border-radius: 6px;">
                  <p style="margin: 0; font-size: 11px; color: #64748B;">Keywords</p>
                  <p style="margin: 4px 0 0 0; font-size: 16px; font-weight: 700; color: #0052CC;">${keywords.length}</p>
                </div>
                <div style="background: #FEF2F2; padding: 8px; border-radius: 6px;">
                  <p style="margin: 0; font-size: 11px; color: #64748B;">Avg Rank</p>
                  <p style="margin: 4px 0 0 0; font-size: 16px; font-weight: 700; color: #FF3B30;">#${Math.round(keywords.reduce((sum, k) => sum + k.currentRank, 0) / keywords.length)}</p>
                </div>
              </div>
            </div>
          `,
        });

        mainMarker.addListener('click', () => {
          infoWindow.open(map, mainMarker);
        });

        // Auto-open info window
        setTimeout(() => infoWindow.open(map, mainMarker), 500);

        // Store in ref instead of state
        markersRef.current = [mainMarker];
      }
    });

    // Cleanup function - only clear if still mounted
    return () => {
      markersRef.current.forEach(marker => {
        try {
          if (marker && marker.setMap) {
            marker.setMap(null);
          }
        } catch (error) {
          // Silently ignore cleanup errors
        }
      });
      markersRef.current = [];
    };
  }, [map, clientLocation, keywords]);

  // Calculate metrics
  const totalRevenueLoss = category ? keywords.reduce((sum, kw) => {
    const metrics = calculateCustomerRevenueLoss(kw, category.avgJobValue, category.conversionRate);
    return sum + metrics.revenueLoss;
  }, 0) : 0;

  const avgRank = keywords.length > 0
    ? Math.round(keywords.reduce((sum, kw) => sum + kw.currentRank, 0) / keywords.length)
    : 0;

  const top3Count = keywords.filter(k => k.currentRank <= 3).length;
  const top10Count = keywords.filter(k => k.currentRank <= 10).length;

  const getRankColor = (rank: number) => {
    if (rank <= 3) return '#00C47E';
    if (rank <= 10) return '#FFA500';
    return '#FF3B30';
  };

  const getRankBadge = (rank: number) => {
    if (rank <= 3) return { label: 'Top 3', color: '#00C47E' };
    if (rank <= 10) return { label: 'Page 1', color: '#FFA500' };
    return { label: 'Page 2+', color: '#FF3B30' };
  };

  return (
    <div className="space-y-6">
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-600">Total Keywords</span>
            <Search className="size-4 text-blue-600" />
          </div>
          <p className="text-3xl mb-1" style={{ fontWeight: 700, color: '#0052CC' }}>{keywords.length}</p>
          <p className="text-xs text-slate-500">Tracked on map</p>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-600">Average Rank</span>
            <Target className="size-4 text-orange-600" />
          </div>
          <p className="text-3xl mb-1" style={{ fontWeight: 700, color: '#0052CC' }}>#{avgRank}</p>
          <p className="text-xs text-slate-500">Across all keywords</p>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-600">Top Rankings</span>
            <TrendingDown className="size-4 text-green-600" />
          </div>
          <p className="text-3xl mb-1" style={{ fontWeight: 700, color: '#00C47E' }}>{top3Count}</p>
          <p className="text-xs text-slate-500">{top10Count} in top 10</p>
        </Card>

        <Card className="p-6" style={{ backgroundColor: '#FFF5F5' }}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-600">Revenue Loss</span>
            <DollarSign className="size-4" style={{ color: '#FF3B30' }} />
          </div>
          <p className="text-3xl mb-1" style={{ fontWeight: 700, color: '#FF3B30' }}>
            ${totalRevenueLoss.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500">Monthly opportunity</p>
        </Card>
      </div>

      {/* Google Map */}
      <Card className="p-0 overflow-hidden">
        {mapsError ? (
          <div className="p-8 text-center" style={{ height: '500px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', backgroundColor: '#F7F9FB' }}>
            <AlertCircle className="size-12 mb-4" style={{ color: '#FF3B30' }} />
            <h3 className="mb-2" style={{ fontWeight: 600, color: '#1e293b' }}>Google Maps API Key Required</h3>
            <p className="text-sm text-slate-600 mb-4 max-w-md">
              To display the interactive Google Maps with GMB locations, please add your Google Maps API key.
            </p>
            <div className="bg-white p-4 rounded-lg border border-slate-200 text-left max-w-md">
              <p className="text-xs mb-2" style={{ fontWeight: 600 }}>How to get a Google Maps API key:</p>
              <ol className="text-xs text-slate-600 space-y-1 ml-4" style={{ listStyleType: 'decimal' }}>
                <li>Go to <a href="https://console.cloud.google.com/" target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">Google Cloud Console</a></li>
                <li>Create a new project or select existing one</li>
                <li>Enable "Maps JavaScript API"</li>
                <li>Create credentials → API key</li>
                <li>Copy the API key and add it above ↑</li>
              </ol>
            </div>
            <div className="mt-6">
              <Button 
                onClick={() => window.location.reload()} 
                style={{ backgroundColor: '#0052CC' }}
              >
                Reload After Adding Key
              </Button>
            </div>
          </div>
        ) : (
          <div 
            id="google-map" 
            ref={mapWrapperRef}
            style={{ 
              width: '100%', 
              height: '500px',
              borderRadius: '8px',
              backgroundColor: '#F7F9FB'
            }}
          >
            {!mapsLoaded && (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 mx-auto mb-4" style={{ borderColor: '#0052CC' }}></div>
                  <p className="text-sm text-slate-600">Loading map...</p>
                </div>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Location Info & Keywords */}
      {clientLocation && (
        <Card className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <MapPin className="size-5" style={{ color: '#0052CC' }} />
            <h3 className="text-slate-900">GMB Location Details</h3>
          </div>
          <div className="mb-6">
            <p className="text-sm text-slate-600 mb-1">Business Location</p>
            <p style={{ fontWeight: 600, color: '#0052CC' }}>{clientLocation}</p>
            {clientAddress && (
              <p className="text-sm text-slate-500 mt-1">{clientAddress}</p>
            )}
          </div>

          <div>
            <h4 className="text-sm mb-3" style={{ fontWeight: 600 }}>Keywords for this Location ({keywords.length})</h4>
            <div className="space-y-2">
              {keywords.slice(0, 10).map((keyword) => {
                const metrics = category ? calculateCustomerRevenueLoss(keyword, category.avgJobValue, category.conversionRate) : null;
                const rankBadge = getRankBadge(keyword.currentRank);

                return (
                  <div 
                    key={keyword.id} 
                    className="flex items-center justify-between p-3 rounded-lg border border-slate-200 hover:border-blue-300 transition-colors"
                  >
                    <div className="flex-1">
                      <p className="text-sm" style={{ fontWeight: 600 }}>{keyword.keyword}</p>
                      <p className="text-xs text-slate-500 mt-1">
                        {keyword.searchVolume.toLocaleString()} searches/mo
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="text-xs text-slate-600">Rank</p>
                        <Badge 
                          variant="secondary"
                          className="mt-1"
                          style={{ 
                            backgroundColor: rankBadge.color + '20',
                            color: rankBadge.color,
                            borderColor: rankBadge.color
                          }}
                        >
                          #{keyword.currentRank}
                        </Badge>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-slate-600">Loss/mo</p>
                        <p className="text-sm mt-1" style={{ fontWeight: 600, color: '#FF3B30' }}>
                          -${metrics?.revenueLoss.toLocaleString() || 0}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
              {keywords.length > 10 && (
                <p className="text-sm text-slate-500 text-center pt-2">
                  + {keywords.length - 10} more keywords
                </p>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* Map Legend */}
      <Card className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full" style={{ backgroundColor: '#0052CC' }}></div>
              <span className="text-sm text-slate-600">Your GMB Location</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full" style={{ backgroundColor: '#00C47E' }}></div>
              <span className="text-sm text-slate-600">Top 3 Rank</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full" style={{ backgroundColor: '#FFA500' }}></div>
              <span className="text-sm text-slate-600">Top 10 Rank</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full" style={{ backgroundColor: '#FF3B30' }}></div>
              <span className="text-sm text-slate-600">Below Top 10</span>
            </div>
          </div>
        </div>
      </Card>

      {/* Error Message */}
      {mapsError && (
        <Card className="p-4 bg-red-100 text-red-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="size-5" />
            <p className="text-sm">{mapsError}</p>
          </div>
        </Card>
      )}
    </div>
  );
});

export default GoogleMapView;