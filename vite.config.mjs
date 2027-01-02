import {readFileSync} from "node:fs"
const version=readFileSync('VERSION','utf8').trim()
if(!/^\d{6}-\d{3,}$/.test(version)) throw Error("Invalid VERSION")
export default {esbuild:{legalComments:"inline"},build:{rollupOptions:{output:{banner:"/*! LifeCost "+version+" */"}}},base:'/LifeCost/',define:{__VERSION__:JSON.stringify(version)}}
