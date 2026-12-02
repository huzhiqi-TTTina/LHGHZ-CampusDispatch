package com.campus.core.model;

import java.util.ArrayList;
import java.util.List;

/** 一整道题：设置 + 路网 + 车 + 订单 + 充电桩。 */
public class Problem {

    private final Settings settings;
    private final Network network;
    private final List<Vehicle> vehicles;
    private final List<Task> tasks;
    private final List<Station> stations;

    public Problem(Settings settings,
                   Network network,
                   List<Vehicle> vehicles,
                   List<Task> tasks,
                   List<Station> stations) {
        this.settings = settings;
        this.network = network;
        this.vehicles = new ArrayList<>(vehicles);
        this.tasks = new ArrayList<>(tasks);
        this.stations = new ArrayList<>(stations);
    }

    public Settings getSettings()      { return settings; }
    public Network getNetwork()        { return network; }
    public List<Vehicle> getVehicles() { return vehicles; }
    public List<Task> getTasks()       { return tasks; }
    public List<Station> getStations() { return stations; }

    @Override
    public String toString() {
        return "Problem{nodes=" + network.getNodes().size()
                + ", edges=" + network.getEdges().size()
                + ", vehicles=" + vehicles.size()
                + ", tasks=" + tasks.size()
                + ", stations=" + stations.size() + "}";
    }
}