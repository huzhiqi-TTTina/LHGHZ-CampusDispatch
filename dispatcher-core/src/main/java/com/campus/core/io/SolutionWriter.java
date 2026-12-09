package com.campus.core.io;

import com.campus.core.model.Solution;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;

import java.io.File;
import java.io.IOException;

/**
 * 把 Solution 对象写成 solution.json。
 * 字段名自动对应 getter 的名字（getRoutes → routes）。
 */
public class SolutionWriter {

    private final ObjectMapper mapper;

    public SolutionWriter() {
        this.mapper = new ObjectMapper();
        // 枚举按 toString() 输出，得到小写的 pickup / delivery / charge
        this.mapper.enable(SerializationFeature.WRITE_ENUMS_USING_TO_STRING);
        // 输出带缩进，人能看
        this.mapper.enable(SerializationFeature.INDENT_OUTPUT);
    }

    public void write(Solution solution, String path) throws IOException {
        mapper.writeValue(new File(path), solution);
    }
}