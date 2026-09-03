/**
 * Licensed to the Apache Software Foundation (ASF) under one
 * or more contributor license agreements.  See the NOTICE file
 * distributed with this work for additional information
 * regarding copyright ownership.  The ASF licenses this file
 * to you under the Apache License, Version 2.0 (the
 * "License"); you may not use this file except in compliance
 * with the License.  You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing,
 * software distributed under the License is distributed on an
 * "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
 * KIND, either express or implied.  See the License for the
 * specific language governing permissions and limitations
 * under the License.
 */

import { getControlsState } from 'src/explore/store';
import exploreReducer, { ExploreState } from './exploreReducer';
import {
  resetExploreControls,
  setStashFormData,
} from '../actions/exploreActions';
import { QueryFormData } from '@superset-ui/core';

jest.mock('src/explore/store', () => ({
  ...jest.requireActual('src/explore/store'),
  getControlsState: jest.fn(),
}));

const mockGetControlsState = getControlsState as jest.MockedFunction<
  typeof getControlsState
>;

test('reset hiddenFormData on SET_STASH_FORM_DATA', () => {
  const initialState: ExploreState = {
    form_data: { a: 3, c: 4 } as unknown as QueryFormData,
    controls: {},
  };
  const action = setStashFormData(true, ['a', 'c']) as Parameters<
    typeof exploreReducer
  >[1];
  const newState = exploreReducer(initialState, action);
  expect(newState.form_data).toEqual({});
  expect(newState.hiddenFormData).toEqual({ a: 3, c: 4 });
  const restoreAction = setStashFormData(false, ['c']) as Parameters<
    typeof exploreReducer
  >[1];
  const newState2 = exploreReducer(newState, restoreAction);
  expect(newState2.form_data).toEqual({ c: 4 });
  expect(newState2.hiddenFormData).toEqual({ a: 3 });
});

test('skips updates when the field is already updated on SET_STASH_FORM_DATA', () => {
  const initialState: ExploreState = {
    form_data: { a: 3, c: 4 } as unknown as QueryFormData,
    hiddenFormData: { b: 2 } as unknown as Partial<QueryFormData>,
    controls: {},
  };
  const restoreAction = setStashFormData(false, ['c', 'd']) as Parameters<
    typeof exploreReducer
  >[1];
  const newState = exploreReducer(initialState, restoreAction);
  expect(newState).toBe(initialState);
});

test('restores the initial chart configuration and rebuilds controls without resetting unrelated state', () => {
  const initialFormData = {
    datasource: '1__table',
    viz_type: 'table',
    row_limit: 1000,
  } as QueryFormData;
  const rebuiltControls = {
    datasource: { value: '1__table' },
    viz_type: { value: 'table' },
    row_limit: { value: 1000 },
  };
  const initialState: ExploreState = {
    initialFormData,
    form_data: {
      ...initialFormData,
      row_limit: 500,
    },
    controls: {
      ...rebuiltControls,
      row_limit: { value: 500 },
      stale_modified_only_control: { value: 'stale' },
    },
    isStarred: true,
    chartStates: {
      1: { state: { page: 2 } },
    },
  };
  mockGetControlsState.mockReturnValue(rebuiltControls as never);

  const newState = exploreReducer(
    initialState,
    resetExploreControls() as Parameters<typeof exploreReducer>[1],
  );

  expect(newState.form_data).toEqual(initialFormData);
  expect(newState.form_data).not.toBe(initialFormData);
  expect(mockGetControlsState).toHaveBeenCalledWith(initialState, initialFormData);
  expect(newState.controls).toEqual(rebuiltControls);
  expect(newState.controls).not.toHaveProperty('stale_modified_only_control');
  expect(newState.isStarred).toBe(true);
  expect(newState.chartStates).toEqual({
    1: { state: { page: 2 } },
  });
});

test('does not update Explore state when no initial configuration is available', () => {
  const initialState: ExploreState = {
    form_data: { viz_type: 'table' } as QueryFormData,
    controls: {},
  };

  expect(
    exploreReducer(
      initialState,
      resetExploreControls() as Parameters<typeof exploreReducer>[1],
    ),
  ).toBe(initialState);
});
