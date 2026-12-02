package com.campus.core.model;

import java.util.ArrayList;
import java.util.List;

/** 一台车的一条路线。 */
public class Route {

    private final int vehicleId;
    private final List<Stop> stops;
    private final int totalDistance;

    public Route(int vehicleId, List<Stop> stops, int totalDistance) {
        this.vehicleId = vehicleId;
        this.stops = new ArrayList<>(stops);
        this.totalDistance = totalDistance;
    }

    public int getVehicleId()     { return vehicleId; }
    public List<Stop> getStops()  { return stops; }
    public int getTotalDistance() { return totalDistance; }
}