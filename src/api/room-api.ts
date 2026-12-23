import {API_ROOM} from '../constants/api';
import axiosInstance from './axiosIns';

export type MyRoom = {code: string; hostKey: string};

// 이미 열어 둔 방이 있으면 서버가 그 방을 준다.
export async function openRoom(name: string): Promise<MyRoom> {
  const res = await axiosInstance.post(API_ROOM.ROOMS, {name});
  return res.data.data;
}

// 열어 둔 방이 없으면 null
export async function getMyRoom(): Promise<MyRoom | null> {
  const res = await axiosInstance.get(API_ROOM.MINE);
  return res.data.data ?? null;
}
