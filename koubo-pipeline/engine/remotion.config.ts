import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
// 渲染并发按机器性能调，M 系列芯片可以开 4–8
// Config.setConcurrency(6);
