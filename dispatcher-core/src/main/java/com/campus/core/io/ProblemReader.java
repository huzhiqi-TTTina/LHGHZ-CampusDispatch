package com.campus.core.io;

import com.campus.core.model.Edge;
import com.campus.core.model.Network;
import com.campus.core.model.Node;
import com.campus.core.model.Problem;
import com.campus.core.model.Settings;
import com.campus.core.model.Station;
import com.campus.core.model.Task;
import com.campus.core.model.Vehicle;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.io.File;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

/**
 * 把 problem.json 读成 Problem 对象。
 * 用 JsonNode 手工映射，model 包不需要任何 Jackson 注解。
 */
public class ProblemReader {

    private final ObjectMapper mapper = new ObjectMapper();

    public Problem read(String path) throws IOException {

        JsonNode root = mapper.readTree(new File(path));

        Settings settings = readSettings(root.get("settings"));

        JsonNode networkNode = root.get("network");
        List<Node> nodes = readNodes(networkNode.get("nodes"));
        List<Edge> edges = readEdges(networkNode.get("edges"));
        Network network = new Network(nodes, edges);

        List<Vehicle> vehicles = readVehicles(root.get("vehicles"));
        List<Task> tasks = readTasks(root.get("tasks"));
        List<Station> stations = readStations(root.get("stations"));

        return new Problem(settings, network, vehicles, tasks, stations);
    }

    private Settings readSettings(JsonNode n) {
        return new Settings(
                n.get("serviceTime").asInt(),
                n.get("batteryRange").asInt());
    }

    private List<Node> readNodes(JsonNode arr) {
        List<Node> list = new ArrayList<>();
        for (JsonNode n : arr) {
            list.add(new Node(
                    n.get("id").asInt(),
                    n.get("x").asInt(),
                    n.get("y").asInt()));
        }
        return list;
    }

    private List<Edge> readEdges(JsonNode arr) {
        List<Edge> list = new ArrayList<>();
        for (JsonNode n : arr) {
            list.add(new Edge(
                    n.get("from").asInt(),
                    n.get("to").asInt(),
                    n.get("dist").asInt(),
                    n.get("time").asInt()));
        }
        return list;
    }

    private List<Vehicle> readVehicles(JsonNode arr) {
        List<Vehicle> list = new ArrayList<>();
        for (JsonNode n : arr) {
            list.add(new Vehicle(
                    n.get("id").asInt(),
                    n.get("startNode").asInt(),
                    n.get("capacity").asInt(),
                    n.get("battery").asInt()));
        }
        return list;
    }

    private List<Task> readTasks(JsonNode arr) {
        List<Task> list = new ArrayList<>();
        for (JsonNode n : arr) {
            list.add(new Task(
                    n.get("id").asInt(),
                    n.get("pickup").asInt(),
                    n.get("delivery").asInt(),
                    n.get("weight").asInt(),
                    n.get("due").asInt()));
        }
        return list;
    }

    private List<Station> readStations(JsonNode arr) {
        List<Station> list = new ArrayList<>();
        for (JsonNode n : arr) {
            list.add(new Station(
                    n.get("id").asInt(),
                    n.get("node").asInt()));
        }
        return list;
    }
}